import qrcode from 'qrcode';
import crypto from 'crypto';
import Bazaar from '../models/Bazaar.js';
import Conference from '../models/Conference.js';
import VisitToken from '../models/VisitToken.js';

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

export const generateEventQRCode = async (req, res) => {
  try {
    const { id } = req.params;
    const path = req.path || '';
    const isBazaar = path.includes('/bazaars');
    const isConference = path.includes('/conferences');
    const eventType = isBazaar ? 'bazaar' : isConference ? 'conference' : null;
    if (!eventType) return res.status(400).json({ success: false, message: 'Invalid event type' });

    // Validate event exists
    let eventObj = null;
    if (eventType === 'bazaar') eventObj = await Bazaar.findById(id);
    if (eventType === 'conference') eventObj = await Conference.findById(id);
    if (!eventObj) return res.status(404).json({ success: false, message: 'Event not found' });

    // Create a token
    const token = crypto.randomBytes(16).toString('hex');
    const maxUses = parseInt(req.body.maxUses || '0', 10) || 0; // 0 = unlimited
    const expiresAt = req.body.expiresAt ? new Date(req.body.expiresAt) : null;

    const visit = new VisitToken({ token, eventType, event: id, maxUses, expiresAt, createdBy: req.user._id });
    await visit.save();

    // QR content: frontend visit URL (frontend will call backend verify endpoint)
    const url = `${FRONTEND_URL}/visit?token=${token}&eventType=${eventType}`;

    // Generate PNG buffer
    const buffer = await qrcode.toBuffer(url, { type: 'png', width: 400, margin: 2 });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `inline; filename="${eventType}-${id}-qrcode.png"`);
    return res.send(buffer);
  } catch (error) {
    console.error('Generate QR error:', error);
    res.status(500).json({ success: false, message: 'Internal server error generating QR' });
  }
};

export const verifyVisitToken = async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) return res.status(400).json({ success: false, message: 'Token required' });

    const visit = await VisitToken.findOne({ token });
    if (!visit) return res.status(404).json({ success: false, message: 'Invalid token' });

    if (visit.expiresAt && visit.expiresAt < new Date()) {
      return res.status(410).json({ success: false, message: 'Token expired' });
    }

    if (visit.maxUses > 0 && visit.uses >= visit.maxUses) {
      return res.status(410).json({ success: false, message: 'Token has reached maximum uses' });
    }

    // Increment uses
    visit.uses = (visit.uses || 0) + 1;
    await visit.save();

    // Fetch event details
    let eventObj = null;
    if (visit.eventType === 'bazaar') eventObj = await Bazaar.findById(visit.event);
    if (visit.eventType === 'conference') eventObj = await Conference.findById(visit.event);

    return res.json({ success: true, data: { event: eventObj, visit: { token: visit.token, uses: visit.uses, maxUses: visit.maxUses } } });
  } catch (error) {
    console.error('Verify visit token error:', error);
    res.status(500).json({ success: false, message: 'Internal server error verifying token' });
  }
};

export default { generateEventQRCode, verifyVisitToken };
