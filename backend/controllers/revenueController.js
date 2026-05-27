const Transaction = require('../models/Transaction');
const User = require('../models/User');

// Get all revenue data
exports.getAllRevenue = async (req, res) => {
  try {
    const revenue = await Transaction.find()
      .populate('vendor', 'name email')
      .sort({ createdAt: -1 });
    res.json(revenue);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create revenue entry
exports.createRevenue = async (req, res) => {
  try {
    const { amount, type, description, vendor, paymentMethod, paymentDate, status, currency } = req.body;

    const revenue = new Transaction({
      amount,
      type: type || 'invoice',
      description,
      vendor,
      paymentMethod,
      paymentDate: paymentDate || null,
      status: status || 'pending',
      currency: currency || 'INR'
    });

    const savedRevenue = await revenue.save();
    await savedRevenue.populate('vendor', 'name email');

    res.status(201).json(savedRevenue);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get revenue by ID
exports.getRevenueById = async (req, res) => {
  try {
    const revenue = await Transaction.findById(req.params.id)
      .populate('vendor', 'name email');
    
    if (!revenue) {
      return res.status(404).json({ message: 'Revenue entry not found' });
    }
    
    res.json(revenue);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update revenue entry
exports.updateRevenue = async (req, res) => {
  try {
    const { amount, type, description, vendor, paymentMethod, paymentDate, status, currency } = req.body;

    const revenue = await Transaction.findByIdAndUpdate(
      req.params.id,
      {
        amount,
        type: type || 'invoice',
        description,
        vendor,
        paymentMethod,
        paymentDate,
        status: status || 'pending',
        currency: currency || 'INR'
      },
      { new: true, runValidators: true }
    ).populate('vendor', 'name email');

    if (!revenue) {
      return res.status(404).json({ message: 'Revenue entry not found' });
    }

    res.json(revenue);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete revenue entry
exports.deleteRevenue = async (req, res) => {
  try {
    const revenue = await Transaction.findByIdAndDelete(req.params.id);
    
    if (!revenue) {
      return res.status(404).json({ message: 'Revenue entry not found' });
    }
    
    res.json({ message: 'Revenue entry deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get revenue by vendor
exports.getRevenueByVendor = async (req, res) => {
  try {
    const revenue = await Transaction.find({ vendor: req.params.vendorId })
      .populate('vendor', 'name email')
      .sort({ createdAt: -1 });
    
    res.json(revenue);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
