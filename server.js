const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'bookings.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readBookings() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error reading bookings.json:', err);
    return [];
  }
}

function writeBookings(bookings) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(bookings, null, 2), 'utf8');
}

app.get('/api/bookings', (req, res) => {
  res.json(readBookings());
});

app.post('/api/bookings', (req, res) => {
  const {
    passengerName,
    phone,
    pickupPoint,
    travelDates,
    days,
    paymentMethod,
    confirmedBy
  } = req.body;

  if (!passengerName || !phone || !pickupPoint || !days || !paymentMethod) {
    return res.status(400).json({ error: 'Tafadhali jaza taarifa zote zinazohitajika.' });
  }

  const numDays = Math.max(1, parseInt(days, 10) || 1);
  const ratePerDay = 20000;
  const totalAmount = numDays * ratePerDay;
  const bookings = readBookings();

  const ticketCode = `BS-2026-${String(bookings.length + 101).padStart(4, '0')}`;
  const newBooking = {
    id: Date.now().toString(),
    ticketCode,
    company: 'Bapta Safaris Limited',
    event: '17th Annual Procurement and Supplies Professionals Conference',
    route: 'Arusha City -> Ngurdoto Lodge (Round Trip)',
    passengerName: String(passengerName).trim(),
    phone: String(phone).trim(),
    pickupPoint,
    travelDates: Array.isArray(travelDates) && travelDates.length > 0 ? travelDates : [`Siku ${numDays}`],
    days: numDays,
    ratePerDay,
    totalAmount,
    paymentMethod,
    confirmedBy: confirmedBy || 'Bapta Safaris Desk',
    status: 'active',
    createdAt: new Date().toISOString()
  };

  bookings.unshift(newBooking);
  writeBookings(bookings);

  res.status(201).json(newBooking);
});

app.patch('/api/bookings/:id/status', (req, res) => {
  const { status } = req.body;
  const allowed = ['active', 'cancelled'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Status isiyokubalika. Tumia active au cancelled.' });
  }

  const bookings = readBookings();
  const index = bookings.findIndex((b) => String(b.id) === String(req.params.id));

  if (index === -1) {
    return res.status(404).json({ error: 'Booking haikupatikana.' });
  }

  bookings[index].status = status;
  writeBookings(bookings);
  res.json(bookings[index]);
});

app.delete('/api/bookings/:id', (req, res) => {
  const bookings = readBookings();
  const filtered = bookings.filter((b) => String(b.id) !== String(req.params.id));

  if (filtered.length === bookings.length) {
    return res.status(404).json({ error: 'Booking haikupatikana.' });
  }

  writeBookings(filtered);
  res.json({ success: true, message: 'Booking imefutwa kikamilifu.' });
});

app.listen(PORT, () => {
  console.log(`Bapta Safaris Transport System inaendeshwa kwenye port ${PORT}`);
});