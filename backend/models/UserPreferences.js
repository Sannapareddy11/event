const mongoose = require("mongoose");

const userPreferencesSchema = new mongoose.Schema({
  userId: { 
    type: mongoose.Schema.Types.ObjectId, 
    ref: "User", 
    required: true,
    unique: true 
  },
  
  // Notification Preferences
  emailNotifications: { 
    type: Boolean, 
    default: true,
    description: "Receive updates via email"
  },
  eventReminders: { 
    type: Boolean, 
    default: true,
    description: "Reminders for upcoming events"
  },
  taskReminders: { 
    type: Boolean, 
    default: true,
    description: "Notifications for task deadlines"
  },
  attendeeUpdates: { 
    type: Boolean, 
    default: false,
    description: "When attendees register or check in"
  },
  systemAlerts: { 
    type: Boolean, 
    default: true,
    description: "Important platform notifications"
  },

  // Additional notification preferences for future use
  pushNotifications: { 
    type: Boolean, 
    default: true,
    description: "Browser push notifications"
  },
  smsNotifications: { 
    type: Boolean, 
    default: false,
    description: "SMS notifications"
  },
  staffAlerts: { 
    type: Boolean, 
    default: true,
    description: "Staff-related notifications"
  },
  budgetAlerts: { 
    type: Boolean, 
    default: true,
    description: "Budget threshold alerts"
  },
  marketingEmails: { 
    type: Boolean, 
    default: false,
    description: "Marketing and promotional emails"
  },

  // Notification frequency settings
  emailFrequency: { 
    type: String, 
    enum: ["immediate", "daily", "weekly", "never"], 
    default: "immediate" 
  },
  digestFrequency: { 
    type: String, 
    enum: ["daily", "weekly", "never"], 
    default: "weekly" 
  },

  // Time preferences
  quietHours: {
    enabled: { type: Boolean, default: false },
    start: { type: String, default: "22:00" }, // 10 PM
    end: { type: String, default: "08:00" }    // 8 AM
  },

  // Timezone for scheduling notifications
  timezone: { 
    type: String, 
    default: "UTC" 
  }
}, { 
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Index for faster lookups
userPreferencesSchema.index({ userId: 1 });

// Pre-save middleware to ensure unique userId
userPreferencesSchema.pre('save', async function(next) {
  if (this.isNew) {
    const existing = await this.constructor.findOne({ userId: this.userId });
    if (existing) {
      throw new Error('User preferences already exist for this user');
    }
  }
  next();
});

module.exports = mongoose.model("UserPreferences", userPreferencesSchema);
