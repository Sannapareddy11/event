const HeroSection = require("../models/HeroSection");

// Get active hero section (public)
exports.getActiveHeroSection = async (req, res) => {
  try {
    const heroSection = await HeroSection.findOne({ isActive: true });
    if (!heroSection) {
      // Return default values if no active hero section exists
      return res.json({
        heading: "The Complete ERP for Event Management Companies",
        subtitle: "Event Management Companies",
        description: "Manage tenants, events, teams, and revenue on one powerful platform. Built for agencies, planners, and enterprise event businesses."
      });
    }
    res.json(heroSection);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all hero sections (super admin)
exports.getAllHeroSections = async (req, res) => {
  try {
    const heroSections = await HeroSection.find().sort({ createdAt: -1 });
    res.json(heroSections);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get hero section by ID (super admin)
exports.getHeroSectionById = async (req, res) => {
  try {
    const heroSection = await HeroSection.findById(req.params.id);
    if (!heroSection) {
      return res.status(404).json({ message: "Hero section not found" });
    }
    res.json(heroSection);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create hero section (super admin)
exports.createHeroSection = async (req, res) => {
  try {
    const {
      heading,
      subtitle,
      description,
      isActive
    } = req.body;

    const heroSection = new HeroSection({
      heading,
      subtitle,
      description,
      isActive: isActive !== undefined ? isActive : true
    });

    const savedHeroSection = await heroSection.save();
    res.status(201).json(savedHeroSection);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update hero section (super admin)
exports.updateHeroSection = async (req, res) => {
  try {
    const {
      heading,
      subtitle,
      description,
      isActive
    } = req.body;

    const heroSection = await HeroSection.findByIdAndUpdate(
      req.params.id,
      {
        heading,
        subtitle,
        description,
        isActive
      },
      { new: true, runValidators: true }
    );

    if (!heroSection) {
      return res.status(404).json({ message: "Hero section not found" });
    }

    res.json(heroSection);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete hero section (super admin)
exports.deleteHeroSection = async (req, res) => {
  try {
    const heroSection = await HeroSection.findByIdAndDelete(req.params.id);
    if (!heroSection) {
      return res.status(404).json({ message: "Hero section not found" });
    }
    res.json({ message: "Hero section deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
