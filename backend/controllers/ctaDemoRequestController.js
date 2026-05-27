const CtaDemoRequest = require("../models/CtaDemoRequest");

// Create new CTA demo request (POST method)
exports.createCtaDemoRequest = async (req, res) => {
  try {
    const { userName, email, phone, date, description, status, priority } = req.body;
    
    if (!userName || !email || !phone || !date || !description) {
      return res.status(400).json({ message: "All required fields must be provided" });
    }

    const ctaDemoRequest = new CtaDemoRequest({
      userName,
      email,
      phone,
      date: new Date(date),
      description,
      status: status || "pending",
      priority: priority || "medium"
    });

    const savedRequest = await ctaDemoRequest.save();
    
    res.status(201).json({ 
      message: "Demo request submitted successfully", 
      data: savedRequest 
    });
  } catch (error) {
    console.error("Error creating CTA demo request:", error);
    res.status(500).json({ message: "Failed to submit demo request" });
  }
};

// Get all CTA demo requests (GET method)
exports.getAllCtaDemoRequests = async (req, res) => {
  try {
    const requests = await CtaDemoRequest.find().sort({ submittedDate: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get CTA demo request by ID (GET method)
exports.getCtaDemoRequestById = async (req, res) => {
  try {
    const request = await CtaDemoRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Demo request not found" });
    }
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update CTA demo request (PUT method)
exports.updateCtaDemoRequestStatus = async (req, res) => {
  try {
    const { status, priority, assignedTo, notes, scheduledDate, scheduledTime } = req.body;
    const request = await CtaDemoRequest.findByIdAndUpdate(
      req.params.id,
      {
        status,
        ...(priority && { priority }),
        ...(assignedTo && { assignedTo }),
        ...(notes && { notes }),
        ...(scheduledDate && { scheduledDate }),
        ...(scheduledTime && { scheduledTime })
      },
      { new: true, runValidators: true }
    );

    if (!request) {
      return res.status(404).json({ message: "Demo request not found" });
    }

    res.json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete CTA demo request (DELETE method)
exports.deleteCtaDemoRequest = async (req, res) => {
  try {
    const request = await CtaDemoRequest.findByIdAndDelete(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Demo request not found" });
    }
    res.json({ message: "Demo request deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
