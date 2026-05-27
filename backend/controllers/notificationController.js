const UserPreferences = require("../models/UserPreferences");

// ── GET /api/notifications/settings ─────────────────────────────────
// Get notification preferences for the authenticated user
exports.getNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    
    let preferences = await UserPreferences.findOne({ userId });
    
    // If no preferences exist, create default ones
    if (!preferences) {
      preferences = await UserPreferences.create({
        userId,
        // Default values will be applied from schema
      });
    }
    
    res.json(preferences);
  } catch (error) {
    console.error("Error fetching notification settings:", error);
    res.status(500).json({ 
      message: "Failed to fetch notification settings", 
      error: error.message 
    });
  }
};

// ── PUT /api/notifications/settings ─────────────────────────────────
// Update notification preferences for the authenticated user
exports.updateNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    const updates = req.body;
    
    // Validate allowed fields
    const allowedFields = [
      'emailNotifications', 'eventReminders', 'taskReminders', 
      'attendeeUpdates', 'systemAlerts', 'pushNotifications', 
      'smsNotifications', 'staffAlerts', 'budgetAlerts', 
      'marketingEmails', 'emailFrequency', 'digestFrequency',
      'quietHours', 'timezone'
    ];
    
    // Filter out any fields that aren't allowed
    const filteredUpdates = {};
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });
    
    // Find or create preferences
    let preferences = await UserPreferences.findOne({ userId });
    
    if (!preferences) {
      // Create new preferences if they don't exist
      preferences = await UserPreferences.create({
        userId,
        ...filteredUpdates
      });
    } else {
      // Update existing preferences
      preferences = await UserPreferences.findOneAndUpdate(
        { userId },
        { $set: filteredUpdates },
        { new: true, runValidators: true }
      );
    }
    
    res.json({
      message: "Notification settings updated successfully",
      preferences
    });
  } catch (error) {
    console.error("Error updating notification settings:", error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: "Validation failed", 
        errors: validationErrors 
      });
    }
    
    res.status(500).json({ 
      message: "Failed to update notification settings", 
      error: error.message 
    });
  }
};

// ── POST /api/notifications/reset ──────────────────────────────────
// Reset notification preferences to defaults
exports.resetNotificationSettings = async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Delete existing preferences
    await UserPreferences.deleteOne({ userId });
    
    // Create new preferences with defaults
    const preferences = await UserPreferences.create({ userId });
    
    res.json({
      message: "Notification settings reset to defaults",
      preferences
    });
  } catch (error) {
    console.error("Error resetting notification settings:", error);
    res.status(500).json({ 
      message: "Failed to reset notification settings", 
      error: error.message 
    });
  }
};

// ── GET /api/notifications/settings/:userId ────────────────────────
// Admin endpoint to get any user's notification settings
exports.getUserNotificationSettings = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Only allow admins or the user themselves
    if (req.user.id !== userId && req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ 
        message: "Access denied. You can only view your own settings." 
      });
    }
    
    let preferences = await UserPreferences.findOne({ userId });
    
    if (!preferences) {
      return res.status(404).json({ 
        message: "No notification settings found for this user" 
      });
    }
    
    res.json(preferences);
  } catch (error) {
    console.error("Error fetching user notification settings:", error);
    res.status(500).json({ 
      message: "Failed to fetch notification settings", 
      error: error.message 
    });
  }
};

// ── PUT /api/notifications/settings/:userId ────────────────────────
// Admin endpoint to update any user's notification settings
exports.updateUserNotificationSettings = async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;
    
    // Only allow admins
    if (req.user.role !== 'admin' && req.user.role !== 'superadmin') {
      return res.status(403).json({ 
        message: "Access denied. Only administrators can update other users' settings." 
      });
    }
    
    // Validate allowed fields
    const allowedFields = [
      'emailNotifications', 'eventReminders', 'taskReminders', 
      'attendeeUpdates', 'systemAlerts', 'pushNotifications', 
      'smsNotifications', 'staffAlerts', 'budgetAlerts', 
      'marketingEmails', 'emailFrequency', 'digestFrequency',
      'quietHours', 'timezone'
    ];
    
    const filteredUpdates = {};
    Object.keys(updates).forEach(key => {
      if (allowedFields.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });
    
    let preferences = await UserPreferences.findOneAndUpdate(
      { userId },
      { $set: filteredUpdates },
      { new: true, runValidators: true, upsert: true }
    );
    
    res.json({
      message: "User notification settings updated successfully",
      preferences
    });
  } catch (error) {
    console.error("Error updating user notification settings:", error);
    
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: "Validation failed", 
        errors: validationErrors 
      });
    }
    
    res.status(500).json({ 
      message: "Failed to update notification settings", 
      error: error.message 
    });
  }
};
