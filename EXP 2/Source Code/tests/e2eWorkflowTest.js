const assert = require('assert');
const http = require('http');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const app = require('../app');
const { seedDatabase } = require('../utils/seed');

async function request(baseUrl, path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  return { status: res.status, data };
}

async function runTests() {
  const mem = await MongoMemoryServer.create({ instance: { dbName: 'qr_bus_test' } });
  await mongoose.connect(mem.getUri());
  await seedDatabase({ forceReset: true });

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    console.log('Running 21 End-to-End Workflows Verification...');

    // 1. Admin logs in and creates a student
    const adminLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { identifier: 'admin', password: 'Pass@1234' },
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const newStudentRes = await request(baseUrl, '/students', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'Test Student E2E',
        email: 'e2estudent@collegebus.edu',
        username: 'e2estudent',
        password: 'Password@123',
        phone: '+91 9876543210',
        rollNumber: '1CB24CS999',
        department: 'CSE',
        year: 2,
      },
    });
    assert.strictEqual(newStudentRes.status, 201);
    const newStudentId = newStudentRes.data.data._id;
    console.log('✓ 1. Admin logged in and created student');

    // 2. Admin registers a driver
    const newDriverRes = await request(baseUrl, '/drivers', {
      method: 'POST',
      token: adminToken,
      body: {
        name: 'E2E Driver',
        email: 'e2edriver@collegebus.edu',
        username: 'e2edriver',
        password: 'Password@123',
        phone: '+91 9876543211',
        employeeId: 'DRV-E2E',
        licenseNumber: 'KA09-E2E-1234',
      },
    });
    assert.strictEqual(newDriverRes.status, 201);
    const newDriverId = newDriverRes.data.data._id;
    console.log('✓ 2. Admin registered driver');

    // 3. Admin adds a bus
    const newBusRes = await request(baseUrl, '/buses', {
      method: 'POST',
      token: adminToken,
      body: {
        busNumber: 'KA-01-CB-9999',
        busCode: 'BUS-E2E',
        model: 'Volvo 9400',
        capacity: 40,
      },
    });
    assert.strictEqual(newBusRes.status, 201);
    const newBusId = newBusRes.data.data._id;
    console.log('✓ 3. Admin added bus');

    // 4. Admin creates a route
    const newRouteRes = await request(baseUrl, '/routes', {
      method: 'POST',
      token: adminToken,
      body: {
        routeCode: 'RT-E2E',
        routeName: 'West Campus Loop',
        origin: 'West Gate',
        destination: 'Main Campus',
        stops: [
          { name: 'West Gate', lat: 12.9716, lng: 77.5946, order: 1 },
          { name: 'Main Campus', lat: 12.9816, lng: 77.6046, order: 2 },
        ],
      },
    });
    assert.strictEqual(newRouteRes.status, 201);
    const newRouteId = newRouteRes.data.data._id;
    console.log('✓ 4. Admin created route');

    // 5. Admin assigns driver and route to bus
    const assignDrvRes = await request(baseUrl, `/buses/${newBusId}/assign-driver`, {
      method: 'PATCH',
      token: adminToken,
      body: { driverId: newDriverId },
    });
    assert.strictEqual(assignDrvRes.status, 200);
    const assignRtRes = await request(baseUrl, `/buses/${newBusId}/assign-route`, {
      method: 'PATCH',
      token: adminToken,
      body: { routeId: newRouteId },
    });
    assert.strictEqual(assignRtRes.status, 200);
    console.log('✓ 5. Admin assigned driver and route to bus');

    // 6. Admin assigns bus to student
    const assignStuRes = await request(baseUrl, `/students/${newStudentId}/assign`, {
      method: 'PATCH',
      token: adminToken,
      body: { busId: newBusId, routeId: newRouteId },
    });
    assert.strictEqual(assignStuRes.status, 200);
    console.log('✓ 6. Admin assigned bus to student');

    // Schedule trip for new bus/driver/route
    const today = new Date().toISOString().slice(0, 10);
    const now = new Date();
    const schedTripRes = await request(baseUrl, '/trips', {
      method: 'POST',
      token: adminToken,
      body: {
        busId: newBusId,
        driverId: newDriverId,
        routeId: newRouteId,
        tripType: 'morning',
        scheduledDate: today,
        attendanceWindowStart: new Date(now.getTime() - 3600000).toISOString(),
        attendanceWindowEnd: new Date(now.getTime() + 3600000).toISOString(),
      },
    });
    assert.strictEqual(schedTripRes.status, 201);
    const tripId = schedTripRes.data.data._id;

    // 7. Driver logs in and views assigned bus
    const drvLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { identifier: 'e2edriver', password: 'Password@123' },
    });
    assert.strictEqual(drvLogin.status, 200);
    const driverToken = drvLogin.data.token;

    const drvDash = await request(baseUrl, '/drivers/me/dashboard', { token: driverToken });
    assert.strictEqual(drvDash.status, 200);
    assert.strictEqual(drvDash.data.data.assignedBus.busCode, 'BUS-E2E');
    console.log('✓ 7. Driver logged in and viewed assigned bus');

    // 8. Driver starts authorized trip (also verify unauthorized driver1 is rejected)
    const drv1Login = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { identifier: 'driver1', password: 'Pass@1234' },
    });
    const unauthStart = await request(baseUrl, `/trips/${tripId}/start`, {
      method: 'POST',
      token: drv1Login.data.token,
    });
    assert.strictEqual(unauthStart.status, 403);

    const startRes = await request(baseUrl, `/trips/${tripId}/start`, {
      method: 'POST',
      token: driverToken,
    });
    assert.strictEqual(startRes.status, 200);
    console.log('✓ 8. Driver started authorized trip (unauthorized start rejected)');

    // Student logs in and fetches signed QR token
    const stuLogin = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { identifier: 'e2estudent', password: 'Password@123' },
    });
    const stuToken = stuLogin.data.token;
    const stuQrRes = await request(baseUrl, '/students/me/qr', { token: stuToken });
    assert.strictEqual(stuQrRes.status, 200);
    const qrToken = stuQrRes.data.data.qrToken;

    // Also fetch student1's QR (assigned to BUS-01, NOT BUS-E2E) for unauthorized bus scan test
    const stu1Login = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { identifier: 'student1', password: 'Pass@1234' },
    });
    const stu1QrRes = await request(baseUrl, '/students/me/qr', { token: stu1Login.data.token });
    const stu1QrToken = stu1QrRes.data.data.qrToken;

    // 9, 10, 11. Scan QR -> backend verifies boarding -> occupancy increases
    const boardRes = await request(baseUrl, '/attendance/scan', {
      method: 'POST',
      token: driverToken,
      body: { qrToken, tripId, scanType: 'boarding' },
    });
    assert.strictEqual(boardRes.status, 200);
    assert.strictEqual(boardRes.data.data.occupancy.current, 1);
    assert.strictEqual(boardRes.data.data.journey.stage, 'Boarding Verified');
    console.log('✓ 9-11. QR scanned, boarding verified, occupancy increased to 1');

    // 12. Duplicate boarding is rejected
    const dupBoard = await request(baseUrl, '/attendance/scan', {
      method: 'POST',
      token: driverToken,
      body: { qrToken, tripId, scanType: 'boarding' },
    });
    assert.strictEqual(dupBoard.status, 409);
    console.log('✓ 12. Duplicate boarding rejected (409)');

    // 13. Unauthorized bus scan is rejected
    const unauthBusScan = await request(baseUrl, '/attendance/scan', {
      method: 'POST',
      token: driverToken,
      body: { qrToken: stu1QrToken, tripId, scanType: 'boarding' },
    });
    assert.strictEqual(unauthBusScan.status, 403);
    console.log('✓ 13. Unauthorized bus scan rejected (403)');

    // 14, 15. Student exit is verified and journey status updated to Journey Completed
    const exitRes = await request(baseUrl, '/attendance/scan', {
      method: 'POST',
      token: driverToken,
      body: { qrToken, tripId, scanType: 'exit' },
    });
    assert.strictEqual(exitRes.status, 200);
    assert.strictEqual(exitRes.data.data.journey.stage, 'Journey Completed');
    assert.strictEqual(exitRes.data.data.occupancy.current, 0);
    console.log('✓ 14-15. Student exit verified, journey completed, occupancy decremented');

    // 16. Incomplete journey is displayed to admin (seeded Diya Patel incomplete journey)
    const incRes = await request(baseUrl, '/attendance/journeys?incomplete=true', {
      token: adminToken,
    });
    assert.strictEqual(incRes.status, 200);
    assert.ok(incRes.data.count >= 1);
    console.log(`✓ 16. Incomplete journeys displayed to admin (${incRes.data.count} flagged)`);

    // 17. GPS location is updated (and deviation detected when far off-route)
    const gpsOk = await request(baseUrl, '/gps/update', {
      method: 'POST',
      token: driverToken,
      body: { tripId, latitude: 12.975, longitude: 77.598, speed: 30 },
    });
    assert.strictEqual(gpsOk.status, 200);
    assert.strictEqual(gpsOk.data.data.isDeviation, false);

    const gpsDev = await request(baseUrl, '/gps/update', {
      method: 'POST',
      token: driverToken,
      body: { tripId, latitude: 12.9, longitude: 77.45, speed: 42 },
    });
    assert.strictEqual(gpsDev.status, 200);
    assert.strictEqual(gpsDev.data.data.isDeviation, true);
    console.log('✓ 17. GPS location updated & route deviation detected');

    // 18. Emergency SOS alert is generated
    const sosRes = await request(baseUrl, '/safety/sos', {
      method: 'POST',
      token: driverToken,
      body: { busId: newBusId, tripId, message: 'E2E Test SOS' },
    });
    assert.strictEqual(sosRes.status, 201);
    console.log('✓ 18. Emergency SOS alert generated');

    // 19. Breakdown report is submitted
    const brkRes = await request(baseUrl, '/safety/breakdowns', {
      method: 'POST',
      token: driverToken,
      body: { busId: newBusId, tripId, description: 'Alternator belt warning light', severity: 'medium' },
    });
    assert.strictEqual(brkRes.status, 201);
    console.log('✓ 19. Breakdown report submitted');

    // 20, 21. Driver ends trip and trip history is saved
    const endRes = await request(baseUrl, `/trips/${tripId}/end`, {
      method: 'POST',
      token: driverToken,
    });
    assert.strictEqual(endRes.status, 200);
    assert.strictEqual(endRes.data.data.trip.status, 'completed');

    const tripsHistory = await request(baseUrl, '/trips?status=completed', { token: adminToken });
    assert.ok(tripsHistory.data.data.some((t) => String(t._id) === String(tripId)));
    console.log('✓ 20-21. Driver ended trip and trip history saved');

    console.log('\nALL 21 END-TO-END WORKFLOWS PASSED!');
  } finally {
    server.close();
    await mongoose.disconnect();
    await mem.stop();
  }
}

runTests().catch((err) => {
  console.error('E2E Test Failed:', err);
  process.exit(1);
});
