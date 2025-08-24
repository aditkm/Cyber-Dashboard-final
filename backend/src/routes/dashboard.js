const express = require('express');
const Risk = require('../models/Risk');
const Alert = require('../models/Alert');
const Device = require('../models/Device');
const Vulnerability = require('../models/Vulnerability');
const { requirePermissions } = require('../middleware/auth');

const router = express.Router();

// Get dashboard metrics
router.get('/metrics', requirePermissions(['dashboard:read']), async (req, res) => {
  try {
    const { from, to } = req.query;
    
    const dateFilter = {};
    if (from || to) {
      dateFilter.createdAt = {};
      if (from) dateFilter.createdAt.$gte = new Date(from);
      if (to) dateFilter.createdAt.$lte = new Date(to);
    }

    const [
      totalAlerts,
      criticalAlerts,
      openRisks,
      openVulns,
      activeThreats,
      compromisedDevices
    ] = await Promise.all([
      Alert.countDocuments({ ...dateFilter, status: { $ne: 'resolved' } }),
      Alert.countDocuments({ ...dateFilter, severity: 'critical', status: { $ne: 'resolved' } }),
      Risk.countDocuments({ ...dateFilter, status: { $in: ['Open', 'In Progress'] } }),
      Vulnerability.countDocuments({ ...dateFilter, status: 'open' }),
      Alert.countDocuments({ ...dateFilter, severity: { $in: ['high', 'critical'] }, status: 'open' }),
      Device.countDocuments({ ...dateFilter, status: 'compromised' })
    ]);

    res.json({
      totalAlerts,
      criticalAlerts,
      openRisks,
      openVulns,
      activeThreats,
      compromisedDevices
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'METRICS_ERROR',
        message: 'Failed to fetch dashboard metrics'
      }
    });
  }
});

// Get dashboard charts data
router.get('/charts', requirePermissions(['dashboard:read']), async (req, res) => {
  try {
    const { from, to } = req.query;
    
    const dateFilter = {};
    if (from || to) {
      dateFilter.createdAt = {};
      if (from) dateFilter.createdAt.$gte = new Date(from);
      if (to) dateFilter.createdAt.$lte = new Date(to);
    }

    // Alerts over time (last 7 days)
    const alertsOverTime = await Alert.aggregate([
      {
        $match: {
          timestamp: {
            $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
          }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$timestamp"
            }
          },
          count: { $sum: 1 },
          critical: {
            $sum: {
              $cond: [{ $eq: ["$severity", "critical"] }, 1, 0]
            }
          },
          high: {
            $sum: {
              $cond: [{ $eq: ["$severity", "high"] }, 1, 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Risks by severity
    const risksByScore = await Risk.aggregate([
      { $match: dateFilter },
      {
        $addFields: {
          riskLevel: {
            $switch: {
              branches: [
                { case: { $gte: [{ $multiply: ["$likelihood", "$impact"] }, 20] }, then: "Critical" },
                { case: { $gte: [{ $multiply: ["$likelihood", "$impact"] }, 15] }, then: "High" },
                { case: { $gte: [{ $multiply: ["$likelihood", "$impact"] }, 8] }, then: "Medium" }
              ],
              default: "Low"
            }
          }
        }
      },
      {
        $group: {
          _id: "$riskLevel",
          count: { $sum: 1 }
        }
      }
    ]);

    // Vulnerabilities by severity
    const vulnsBySeverity = await Vulnerability.aggregate([
      { $match: { ...dateFilter, status: 'open' } },
      {
        $group: {
          _id: "$severity",
          count: { $sum: 1 }
        }
      }
    ]);

    // Top alert sources
    const topAlertSources = await Alert.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: "$source",
          count: { $sum: 1 },
          criticalCount: {
            $sum: {
              $cond: [{ $eq: ["$severity", "critical"] }, 1, 0]
            }
          }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 5 }
    ]);

    // Device status distribution
    const deviceStatus = await Device.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 }
        }
      }
    ]);

    // Threat trends (EDR)
    const threatTrends = await Alert.aggregate([
      {
        $match: {
          timestamp: {
            $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          },
          category: "endpoint_detection"
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$timestamp"
            }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      alertsOverTime,
      risksByScore,
      vulnsBySeverity,
      topAlertSources,
      deviceStatus,
      threatTrends
    });

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'CHARTS_ERROR',
        message: 'Failed to fetch chart data'
      }
    });
  }
});

// Get heatmap data
router.get('/heatmap', requirePermissions(['dashboard:read']), async (req, res) => {
  try {
    const heatmapData = await Alert.aggregate([
      {
        $match: {
          timestamp: {
            $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          },
          'enrichment.geoLocation.coordinates': { $exists: true }
        }
      },
      {
        $group: {
          _id: {
            lat: "$enrichment.geoLocation.coordinates.lat",
            lng: "$enrichment.geoLocation.coordinates.lng",
            country: "$enrichment.geoLocation.country"
          },
          count: { $sum: 1 },
          severity: { $max: "$severity" }
        }
      },
      {
        $project: {
          _id: 0,
          lat: "$_id.lat",
          lng: "$_id.lng",
          country: "$_id.country",
          count: 1,
          severity: 1,
          intensity: {
            $switch: {
              branches: [
                { case: { $eq: ["$severity", "critical"] }, then: 4 },
                { case: { $eq: ["$severity", "high"] }, then: 3 },
                { case: { $eq: ["$severity", "medium"] }, then: 2 }
              ],
              default: 1
            }
          }
        }
      }
    ]);

    res.json(heatmapData);

  } catch (error) {
    res.status(500).json({
      error: {
        code: 'HEATMAP_ERROR',
        message: 'Failed to fetch heatmap data'
      }
    });
  }
});

module.exports = router;