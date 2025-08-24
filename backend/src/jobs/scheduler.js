const cron = require('node-cron');
const logger = require('../utils/logger');
const Integration = require('../models/Integration');
const Alert = require('../models/Alert');
const Device = require('../models/Device');
const Threat = require('../models/Threat');
const Vulnerability = require('../models/Vulnerability');
const CVECache = require('../models/CVECache');

class JobScheduler {
  constructor() {
    this.jobs = new Map();
  }

  start() {
    logger.info('Starting job scheduler...');

    // SIEM polling - every 5 minutes
    this.scheduleJob('siem-polling', '*/5 * * * *', this.pollSIEMIntegrations);

    // EDR polling - every 10 minutes
    this.scheduleJob('edr-polling', '*/10 * * * *', this.pollEDRIntegrations);

    // Vulnerability sync - every hour
    this.scheduleJob('vuln-sync', '0 * * * *', this.syncVulnerabilities);

    // ServiceNow GRC sync - every hour
    this.scheduleJob('grc-sync', '0 * * * *', this.syncGRCData);

    // CVE cache refresh - every 6 hours
    this.scheduleJob('cve-refresh', '0 */6 * * *', this.refreshCVECache);

    // Cleanup old data - daily at 2 AM
    this.scheduleJob('cleanup', '0 2 * * *', this.cleanupOldData);

    // Health check - every 15 minutes
    this.scheduleJob('health-check', '*/15 * * * *', this.healthCheck);

    logger.info(`Scheduled ${this.jobs.size} background jobs`);
  }

  stop() {
    logger.info('Stopping job scheduler...');
    this.jobs.forEach((job, name) => {
      job.destroy();
      logger.info(`Stopped job: ${name}`);
    });
    this.jobs.clear();
  }

  scheduleJob(name, schedule, handler) {
    try {
      const job = cron.schedule(schedule, async () => {
        const startTime = Date.now();
        logger.info(`Starting job: ${name}`);
        
        try {
          await handler.call(this);
          const duration = Date.now() - startTime;
          logger.info(`Completed job: ${name} (${duration}ms)`);
        } catch (error) {
          const duration = Date.now() - startTime;
          logger.error(`Job failed: ${name} (${duration}ms)`, error);
        }
      }, {
        scheduled: false
      });

      this.jobs.set(name, job);
      job.start();
      logger.info(`Scheduled job: ${name} (${schedule})`);
    } catch (error) {
      logger.error(`Failed to schedule job: ${name}`, error);
    }
  }

  async pollSIEMIntegrations() {
    const integrations = await Integration.find({
      type: { $in: ['splunk', 'qradar'] },
      status: 'active',
      enabled: true
    });

    for (const integration of integrations) {
      try {
        await this.pollSIEMData(integration);
      } catch (error) {
        logger.error(`SIEM polling failed for ${integration.name}:`, error);
        await this.updateIntegrationError(integration, error);
      }
    }
  }

  async pollEDRIntegrations() {
    const integrations = await Integration.find({
      type: { $in: ['crowdstrike', 'sentinelone', 'defender'] },
      status: 'active',
      enabled: true
    });

    for (const integration of integrations) {
      try {
        await this.pollEDRData(integration);
      } catch (error) {
        logger.error(`EDR polling failed for ${integration.name}:`, error);
        await this.updateIntegrationError(integration, error);
      }
    }
  }

  async syncVulnerabilities() {
    const integrations = await Integration.find({
      type: { $in: ['qualys', 'tenable', 'rapid7'] },
      status: 'active',
      enabled: true
    });

    for (const integration of integrations) {
      try {
        await this.syncVulnerabilityData(integration);
      } catch (error) {
        logger.error(`Vulnerability sync failed for ${integration.name}:`, error);
        await this.updateIntegrationError(integration, error);
      }
    }
  }

  async syncGRCData() {
    const integrations = await Integration.find({
      type: 'servicenow',
      status: 'active',
      enabled: true
    });

    for (const integration of integrations) {
      try {
        await this.syncServiceNowData(integration);
      } catch (error) {
        logger.error(`GRC sync failed for ${integration.name}:`, error);
        await this.updateIntegrationError(integration, error);
      }
    }
  }

  async refreshCVECache() {
    try {
      // Get frequently accessed CVEs that need refresh
      const staleCVEs = await CVECache.find({
        lastFetchedAt: {
          $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) // Older than 24 hours
        }
      }).limit(100);

      for (const cve of staleCVEs) {
        try {
          await this.refreshCVEData(cve.cveId);
        } catch (error) {
          logger.error(`Failed to refresh CVE ${cve.cveId}:`, error);
        }
      }

      logger.info(`Refreshed ${staleCVEs.length} CVE entries`);
    } catch (error) {
      logger.error('CVE cache refresh failed:', error);
    }
  }

  async cleanupOldData() {
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);

      // Clean up resolved alerts older than 30 days
      const deletedAlerts = await Alert.deleteMany({
        status: 'resolved',
        updatedAt: { $lt: thirtyDaysAgo }
      });

      // Clean up old audit logs older than 90 days (keep critical ones)
      const AuditLog = require('../models/AuditLog');
      const deletedAudits = await AuditLog.deleteMany({
        severity: { $ne: 'critical' },
        at: { $lt: ninetyDaysAgo }
      });

      // Clean up old device heartbeats
      await Device.updateMany(
        { lastSeenAt: { $lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
        { status: 'offline' }
      );

      logger.info(`Cleanup completed: ${deletedAlerts.deletedCount} alerts, ${deletedAudits.deletedCount} audit logs`);
    } catch (error) {
      logger.error('Data cleanup failed:', error);
    }
  }

  async healthCheck() {
    try {
      // Check database connectivity
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState !== 1) {
        logger.error('Database connection unhealthy');
        return;
      }

      // Check integration health
      const unhealthyIntegrations = await Integration.find({
        status: 'error',
        enabled: true
      });

      if (unhealthyIntegrations.length > 0) {
        logger.warn(`${unhealthyIntegrations.length} integrations are unhealthy`);
      }

      // Check for stale data
      const staleAlerts = await Alert.countDocuments({
        status: 'open',
        timestamp: { $lt: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      });

      if (staleAlerts > 100) {
        logger.warn(`${staleAlerts} stale alerts detected`);
      }

    } catch (error) {
      logger.error('Health check failed:', error);
    }
  }

  // Integration-specific polling methods
  async pollSIEMData(integration) {
    // Implementation would depend on the specific SIEM type
    logger.info(`Polling SIEM data from ${integration.name}`);
    
    // Update last sync time
    integration.lastSyncAt = new Date();
    await integration.save();
  }

  async pollEDRData(integration) {
    // Implementation would depend on the specific EDR type
    logger.info(`Polling EDR data from ${integration.name}`);
    
    // Update last sync time
    integration.lastSyncAt = new Date();
    await integration.save();
  }

  async syncVulnerabilityData(integration) {
    // Implementation would depend on the specific vulnerability scanner
    logger.info(`Syncing vulnerability data from ${integration.name}`);
    
    // Update last sync time
    integration.lastSyncAt = new Date();
    await integration.save();
  }

  async syncServiceNowData(integration) {
    // Implementation would sync with ServiceNow GRC tables
    logger.info(`Syncing GRC data from ${integration.name}`);
    
    // Update last sync time
    integration.lastSyncAt = new Date();
    await integration.save();
  }

  async refreshCVEData(cveId) {
    const axios = require('axios');
    
    try {
      const response = await axios.get(`https://cve.circl.lu/api/cve/${cveId}`, {
        timeout: 10000
      });
      
      if (response.data) {
        await CVECache.findOneAndUpdate(
          { cveId },
          {
            cveId,
            cvss: response.data.cvss,
            summary: response.data.summary,
            cwe: response.data.cwe,
            references: response.data.references || [],
            source: 'cve.circl.lu',
            lastFetchedAt: new Date()
          },
          { upsert: true }
        );
      }
    } catch (error) {
      logger.error(`Failed to refresh CVE ${cveId}:`, error.message);
    }
  }

  async updateIntegrationError(integration, error) {
    integration.status = 'error';
    integration.lastErrorAt = new Date();
    integration.lastError = error.message;
    integration.syncStats.failedSyncs += 1;
    await integration.save();
  }
}

const jobScheduler = new JobScheduler();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, stopping job scheduler...');
  jobScheduler.stop();
});

process.on('SIGINT', () => {
  logger.info('Received SIGINT, stopping job scheduler...');
  jobScheduler.stop();
});

module.exports = jobScheduler;