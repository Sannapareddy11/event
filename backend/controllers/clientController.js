const Client = require("../models/Client");

exports.createClient = async (req, res) => {
  try {
    const User = require("../models/User");
    const { name, email, phone, company, address, notes } = req.body;
    if (!name) return res.status(400).json({ message: "Client name required" });
    // Manager-created records should belong to their company admin
    let ownerId = req.user.id;
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      if (me?.createdBy) ownerId = me.createdBy.toString();
    }
    const client = await Client.create({ name, email, phone, company, address, notes, createdBy: ownerId });
    res.status(201).json(client);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.listClients = async (req, res) => {
  try {
    const User = require("../models/User");
    const q = {};
    
    // Superadmin sees ALL clients
    if (req.user.role === "superadmin") {
      const clients = await Client.find(q).sort({ createdAt: -1 });
      return res.json(clients);
    }

    // Admin sees company clients (admin + any staff/manager created under them)
    if (req.user.role === "admin") {
      const childUsers = await User.find({ createdBy: req.user.id }).select("_id");
      const ids = [req.user.id, ...childUsers.map(u => u._id.toString())];
      q.createdBy = { $in: ids };
      const clients = await Client.find(q).sort({ createdAt: -1 });
      return res.json(clients);
    }

    // Manager should see clients created by their company admin
    if (req.user.role === "manager") {
      const me = await User.findById(req.user.id).select("createdBy");
      q.createdBy = me?.createdBy || req.user.id;
      const clients = await Client.find(q).sort({ createdAt: -1 });
      return res.json(clients);
    }

    // Other roles: fallback to own
    q.createdBy = req.user.id;
    const clients = await Client.find(q).sort({ createdAt: -1 });
    res.json(clients);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.getClient = async (req, res) => {
  try {
    const c = await Client.findById(req.params.id);
    if (!c) return res.status(404).json({ message: "Client not found" });
    
    // Only superadmin or the admin who created the client can view
    if (req.user.role !== "superadmin" && c.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only view clients you created" });
    }
    
    res.json(c);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.updateClient = async (req, res) => {
  try {
    const c = await Client.findById(req.params.id);
    if (!c) return res.status(404).json({ message: "Client not found" });
    
    // Only superadmin or the admin who created the client can update
    if (req.user.role !== "superadmin" && c.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only update clients you created" });
    }
    
    Object.assign(c, req.body);
    await c.save();
    res.json(c);
  } catch (e) { res.status(500).json({ message: e.message }); }
};

exports.deleteClient = async (req, res) => {
  try {
    const c = await Client.findById(req.params.id);
    if (!c) return res.status(404).json({ message: "Client not found" });
    
    // Only superadmin or the admin who created the client can delete
    if (req.user.role !== "superadmin" && c.createdBy?.toString() !== req.user.id) {
      return res.status(403).json({ message: "You can only delete clients you created" });
    }
    
    await c.deleteOne();
    res.json({ message: "Client deleted successfully" });
  } catch (e) { res.status(500).json({ message: e.message }); }
};
