const Stats = require("../models/Stats");
const User = require("../models/User");
const Event = require("../models/Event");

// Get current stats
exports.getStats = async (req, res) => {
  try {
    let stats = await Stats.findOne();
    
    // Calculate dynamic stats from database
    const activeCompanies = await User.countDocuments({ 
      $or: [
        { role: 'admin' },
        { role: 'vendor' }
      ],
      status: 'active'
    });
    
    const totalEvents = await Event.countDocuments({});
    
    const happyCustomers = await User.countDocuments({ 
      $or: [
        { role: 'admin' },
        { role: 'vendor' },
        { role: 'user' }
      ]
    });
    
    // If no stats exist, create default stats with dynamic values
    if (!stats) {
      stats = new Stats({
        eventsManaged: totalEvents,
        activeCompanies: activeCompanies,
        happyCustomers: happyCustomers,
        uptime: "99.9%"
      });
      await stats.save();
    } else {
      // Update with dynamic values
      stats.eventsManaged = totalEvents;
      stats.activeCompanies = activeCompanies;
      stats.happyCustomers = happyCustomers;
      stats.lastUpdated = Date.now();
      await stats.save();
    }
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update stats
exports.updateStats = async (req, res) => {
  try {
    const { uptime } = req.body;
    
    let stats = await Stats.findOne();
    
    // Recalculate dynamic values
    const activeCompanies = await User.countDocuments({ 
      $or: [
        { role: 'admin' },
        { role: 'vendor' }
      ],
      status: 'active'
    });
    
    const totalEvents = await Event.countDocuments({});
    
    const happyCustomers = await User.countDocuments({ 
      $or: [
        { role: 'admin' },
        { role: 'vendor' },
        { role: 'user' }
      ]
    });
    
    if (!stats) {
      stats = new Stats({
        eventsManaged: totalEvents,
        activeCompanies: activeCompanies,
        happyCustomers: happyCustomers,
        uptime: uptime || "99.9%"
      });
    } else {
      // Only allow manual override of uptime, keep other values dynamic
      stats.eventsManaged = totalEvents;
      stats.activeCompanies = activeCompanies;
      stats.happyCustomers = happyCustomers;
      if (uptime !== undefined) stats.uptime = uptime;
      stats.lastUpdated = Date.now();
    }
    
    await stats.save();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Reset stats to defaults
exports.resetStats = async (req, res) => {
  try {
    let stats = await Stats.findOne();
    
    if (!stats) {
      stats = new Stats();
    } else {
      stats.eventsManaged = 12000;
      stats.activeCompanies = 700;
      stats.happyCustomers = 53000;
      stats.uptime = "99.9%";
      stats.lastUpdated = Date.now();
    }
    
    await stats.save();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
