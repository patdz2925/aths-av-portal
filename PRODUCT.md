# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Requesters (Students & Teachers):** Request AV equipment or classroom TV troubleshooting from classrooms, typically by scanning a QR code on a phone.
- **AV Technicians (Admin):** ATecHS Society student technicians who triage incoming tickets, assign themselves, update statuses, and manage equipment inventory via the PIN-protected Admin tab.

## Product Purpose

The ATHS AV Technician Portal lets students and teachers at Assumpta Technical High School borrow AV equipment (HDMI cables, speakers, microphones, extension cords, projectors, adapters, TV remotes) and report classroom TV/AV issues in seconds, while giving ATecHS Society technicians a real-time queue to fulfill, track, and recover gear. Success means faster classroom issue resolution, clear accountability (requester ID, section, teacher-in-charge, room, return time), and zero lost equipment.

## Positioning

A school-specific, QR-to-ticket workflow that replaces paper logs and ad-hoc chat messages with instant ticket codes (`AV-xxxx`), live inventory availability, and real-time Server-Sent Events (SSE) status tracking tailored to ATHS classrooms and ATecHS student technicians.

## Operating Context

- **Classroom & Mobile QR Flow:** Requesters scan a classroom/portal QR code on mobile devices to submit borrow or troubleshooting requests between or during classes.
- **AV Room & Dispatch:** ATecHS technicians monitor the Admin queue, claim tickets, record tech notes, and mark gear as borrowed or returned.
- **Deployment & Persistence:** Node.js/Express 5 server (`aths-av-portal/server.js`) with JSON file persistence (`data/db.json`), SSE real-time updates, and Render hosting (`render.yaml`).

## Capabilities and Constraints

- **Core Workflows:** Equipment borrowing (`borrow` requests with multi-item selection and return time), classroom TV/AV troubleshooting (`troubleshoot` requests with urgency and issue type), ticket status tracking (`Track Status`), and PIN-protected `AV Tech Admin` management (`ADMIN_PIN`).
- **Technical Constraints:** Preserve vanilla HTML/CSS/JS frontend (`aths-av-portal/public/index.html`, `app.js`, `styles.css`) and Express 5 backend (`aths-av-portal/server.js`) with `qrcode` and SSE support.
- **Safety & Hygiene:** Preserve server-side profanity/blocked-term filtering on submitted requests.
- **Mobile-First QR Flow:** All requester flows must remain fast and usable on mobile viewports.

## Brand Commitments

- **Identity:** Assumpta Technical High School (ATHS) × ATecHS Society ("Built by ATecHS Society").
- **Existing Assets:** `aths-av-portal/public/assets/fusion-logo.png`, `aths-av-portal/public/assets/fusion-logo.jpg`, `aths-av-portal/public/assets/atechs-logo.jpg`, `aths-av-portal/public/assets/aths-logo.jpg`.

## Evidence on Hand

- Working web portal at `aths-av-portal/public/index.html` with 4 tabs (`Home`, `New Request`, `Track Status`, `AV Tech Admin`).
- Product showcase page at `aths-av-portal/public/showcase.html`.
- Backend API, SSE stream, and 7-item default inventory in `aths-av-portal/server.js`.

## Product Principles

1. **Seconds to Submit:** Classroom requesters should be able to borrow gear or report a TV issue in a few taps without creating an account.
2. **Live Transparency:** Inventory counts and ticket statuses update in real time so teachers and students know what is available and when help is on the way.
3. **Clear Accountability:** Every borrow and support request ties to a room, requester identity, and teacher-in-charge so gear is reliably returned.
4. **Student-Tech Ready:** The Admin workflow stays lightweight and structured for student technicians managing queues between classes.
