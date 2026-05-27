const DemoRequest = require("../models/DemoRequest");

// Create new demo request (POST method)
exports.createDemoRequest = async (req, res) => {
  try {
    const { userName, email, phone, date, description, status, companySize, industry } = req.body;
    
    if (!userName || !email || !phone || !date || !description) {
      return res.status(400).json({ message: "All required fields must be provided" });
    }

    const demoRequest = new DemoRequest({
      userName,
      email,
      phone,
      date: new Date(date),
      description,
      status: status || "pending",
      companySize: companySize || "",
      industry: industry || ""
    });

    const savedRequest = await demoRequest.save();
    
    res.status(201).json({ 
      message: "Demo request submitted successfully", 
      data: savedRequest 
    });
  } catch (error) {
    console.error("Error creating demo request:", error);
    res.status(500).json({ message: "Failed to submit demo request" });
  }
};

// Get all demo requests (GET method)
exports.getAllDemoRequests = async (req, res) => {
  try {
    const requests = await DemoRequest.find().sort({ submittedDate: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get demo request by ID (GET method)
exports.getDemoRequestById = async (req, res) => {
  try {
    const request = await DemoRequest.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Demo request not found" });
    }
    res.json(request);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update demo request (PUT method)
exports.updateDemoRequestStatus = async (req, res) => {
  try {
    const { status, priority, assignedTo, notes, scheduledDate, scheduledTime } = req.body;
    const request = await DemoRequest.findByIdAndUpdate(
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

// Delete demo request (DELETE method)
exports.deleteDemoRequest = async (req, res) => {
  try {
    const request = await DemoRequest.findByIdAndDelete(req.params.id);
    if (!request) {
      return res.status(404).json({ message: "Demo request not found" });
    }
    res.json({ message: "Demo request deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
