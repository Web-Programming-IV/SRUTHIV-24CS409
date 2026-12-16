const User = require('../models/User');
const Student = require('../models/Student');
const Driver = require('../models/Driver');
const Bus = require('../models/Bus');
const Route = require('../models/Route');
const Trip = require('../models/Trip');
const Attendance = require('../models/Attendance');
const JourneyRecord = require('../models/JourneyRecord');
const GPSLocation = require('../models/GPSLocation');
const VehicleInspection = require('../models/VehicleInspection');
const DutyHour = require('../models/DutyHour');
const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Pass@1234';

async function seedDatabase({ forceReset = false } = {}) {
  if (forceReset) {
    await Promise.all([
      User.deleteMany({}),
      Student.deleteMany({}),
      Driver.deleteMany({}),
      Bus.deleteMany({}),
      Route.deleteMany({}),
      Trip.deleteMany({}),
      Attendance.deleteMany({}),
      JourneyRecord.deleteMany({}),
      GPSLocation.deleteMany({}),
      VehicleInspection.deleteMany({}),
      DutyHour.deleteMany({}),
      Complaint.deleteMany({}),
      Notification.deleteMany({}),
    ]);
  }

  // 1. Admin User
  await User.create({
    name: 'Dr. Kavitha Rao (Transport Admin)',
    email: 'admin@collegebus.edu',
    username: 'admin',
    passwordHash: DEMO_PASSWORD,
    role: 'admin',
    phone: '+91 98450 11001',
  });

  // 2. 3 Routes
  const routes = await Route.insertMany([
    {
      routeCode: 'RT-NORTH',
      routeName: 'North Tech Corridor',
      origin: 'Yelahanka Hub',
      destination: 'Smart College Main Campus',
      distanceKm: 18.5,
      morningStartTime: '07:30',
      eveningStartTime: '16:30',
      stops: [
        { name: 'Yelahanka Hub', lat: 13.1007, lng: 77.5963, order: 1, estimatedTime: '07:30' },
        { name: 'Hebbal Flyover', lat: 13.0358, lng: 77.597, order: 2, estimatedTime: '07:48' },
        { name: 'Mekhri Circle', lat: 13.0124, lng: 77.5855, order: 3, estimatedTime: '08:02' },
        { name: 'Main Campus Gate', lat: 12.9716, lng: 77.5946, order: 4, estimatedTime: '08:20' },
      ],
      pathCoordinates: [
        [13.1007, 77.5963],
        [13.068, 77.5966],
        [13.0358, 77.597],
        [13.0124, 77.5855],
        [12.9716, 77.5946],
      ],
    },
    {
      routeCode: 'RT-EAST',
      routeName: 'East IT Park Express',
      origin: 'Whitefield Depot',
      destination: 'Smart College Main Campus',
      distanceKm: 21.0,
      morningStartTime: '07:15',
      eveningStartTime: '16:45',
      stops: [
        { name: 'Whitefield Depot', lat: 12.9698, lng: 77.7499, order: 1, estimatedTime: '07:15' },
        { name: 'Marathahalli Bridge', lat: 12.9592, lng: 77.6974, order: 2, estimatedTime: '07:35' },
        { name: 'Indiranagar Metro', lat: 12.9784, lng: 77.6408, order: 3, estimatedTime: '07:55' },
        { name: 'Main Campus Gate', lat: 12.9716, lng: 77.5946, order: 4, estimatedTime: '08:20' },
      ],
      pathCoordinates: [
        [12.9698, 77.7499],
        [12.9592, 77.6974],
        [12.9784, 77.6408],
        [12.9716, 77.5946],
      ],
    },
    {
      routeCode: 'RT-SOUTH',
      routeName: 'South Ring Road Shuttle',
      origin: 'Electronic City Phase 1',
      destination: 'Smart College Main Campus',
      distanceKm: 19.8,
      morningStartTime: '07:20',
      eveningStartTime: '16:40',
      stops: [
        { name: 'Electronic City', lat: 12.8452, lng: 77.6602, order: 1, estimatedTime: '07:20' },
        { name: 'Silk Board Junction', lat: 12.9177, lng: 77.6238, order: 2, estimatedTime: '07:42' },
        { name: 'Koramangala BDA', lat: 12.9352, lng: 77.6245, order: 3, estimatedTime: '07:58' },
        { name: 'Main Campus Gate', lat: 12.9716, lng: 77.5946, order: 4, estimatedTime: '08:20' },
      ],
      pathCoordinates: [
        [12.8452, 77.6602],
        [12.9177, 77.6238],
        [12.9352, 77.6245],
        [12.9716, 77.5946],
      ],
    },
  ]);

  // 3. 3 Drivers + 3 Buses
  const driverSeed = [
    {
      name: 'Rajesh Kumar',
      email: 'driver1@collegebus.edu',
      username: 'driver1',
      phone: '+91 98450 22001',
      employeeId: 'DRV-101',
      licenseNumber: 'KA01-DL-20190011',
      experienceYears: 8,
    },
    {
      name: 'Suresh Nair',
      email: 'driver2@collegebus.edu',
      username: 'driver2',
      phone: '+91 98450 22002',
      employeeId: 'DRV-102',
      licenseNumber: 'KA02-DL-20200044',
      experienceYears: 6,
    },
    {
      name: 'Mahesh Gowda',
      email: 'driver3@collegebus.edu',
      username: 'driver3',
      phone: '+91 98450 22003',
      employeeId: 'DRV-103',
      licenseNumber: 'KA03-DL-20180077',
      experienceYears: 10,
    },
  ];

  const busSeed = [
    { busNumber: 'KA-01-CB-1001', busCode: 'BUS-01', model: 'Tata Starbus Ultra AC', capacity: 40 },
    { busNumber: 'KA-01-CB-1002', busCode: 'BUS-02', model: 'Ashok Leyland Lynx', capacity: 45 },
    { busNumber: 'KA-01-CB-1003', busCode: 'BUS-03', model: 'Eicher Skyline Pro', capacity: 36 },
  ];

  const drivers = [];
  const buses = [];

  for (let i = 0; i < 3; i += 1) {
    const dUser = await User.create({
      name: driverSeed[i].name,
      email: driverSeed[i].email,
      username: driverSeed[i].username,
      passwordHash: DEMO_PASSWORD,
      role: 'driver',
      phone: driverSeed[i].phone,
    });

    const driver = await Driver.create({
      user: dUser._id,
      employeeId: driverSeed[i].employeeId,
      licenseNumber: driverSeed[i].licenseNumber,
      phone: driverSeed[i].phone,
      experienceYears: driverSeed[i].experienceYears,
      status: 'available',
      totalDutyHours: 14.5 + i * 2,
    });

    const stop = routes[i].stops[1];
    const bus = await Bus.create({
      busNumber: busSeed[i].busNumber,
      busCode: busSeed[i].busCode,
      model: busSeed[i].model,
      capacity: busSeed[i].capacity,
      assignedDriver: driver._id,
      assignedRoute: routes[i]._id,
      status: 'active',
      currentOccupancy: 0,
      lastKnownLocation: {
        lat: stop.lat,
        lng: stop.lng,
        speed: 32,
        updatedAt: new Date(),
      },
    });

    driver.assignedBus = bus._id;
    await driver.save();

    drivers.push(driver);
    buses.push(bus);
  }

  // 4. 10 Students assigned across the 3 buses/routes
  const studentNames = [
    ['Aarav Sharma', 'CSE', 3, 'Hebbal Flyover'],
    ['Diya Patel', 'ISE', 2, 'Mekhri Circle'],
    ['Rohan Verma', 'ECE', 4, 'Yelahanka Hub'],
    ['Sneha Reddy', 'CSE', 2, 'Hebbal Flyover'],
    ['Vikram Joshi', 'MECH', 3, 'Marathahalli Bridge'],
    ['Ananya Iyer', 'AI&ML', 1, 'Indiranagar Metro'],
    ['Karthik Menon', 'CSE', 4, 'Whitefield Depot'],
    ['Pooja Deshmukh', 'ECE', 2, 'Silk Board Junction'],
    ['Siddharth Rao', 'ISE', 3, 'Koramangala BDA'],
    ['Meera Krishnan', 'AI&ML', 2, 'Electronic City'],
  ];

  const students = [];
  for (let i = 0; i < studentNames.length; i += 1) {
    const [fullName, dept, yr, stopName] = studentNames[i];
    const busIndex = i < 4 ? 0 : i < 7 ? 1 : 2;
    const num = i + 1;
    const sUser = await User.create({
      name: fullName,
      email: `student${num}@collegebus.edu`,
      username: `student${num}`,
      passwordHash: DEMO_PASSWORD,
      role: 'student',
      phone: `+91 99001 100${String(num).padStart(2, '0')}`,
    });

    const student = await Student.create({
      user: sUser._id,
      rollNumber: `1CB22${dept.replace(/[^A-Z]/g, '').slice(0, 2)}${String(num).padStart(3, '0')}`,
      department: dept,
      year: yr,
      phone: sUser.phone,
      guardianPhone: `+91 98001 200${String(num).padStart(2, '0')}`,
      assignedBus: buses[busIndex]._id,
      assignedRoute: routes[busIndex]._id,
      boardingStop: stopName,
    });
    students.push(student);
  }

  // 5. Sample Morning & Evening Trips (today + yesterday)
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const yesterdayDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  const windowOpen = new Date(now.getTime() - 2 * 60 * 60 * 1000);
  const windowClose = new Date(now.getTime() + 6 * 60 * 60 * 1000);

  const trips = [];
  for (let i = 0; i < 3; i += 1) {
    // Yesterday completed morning trip
    const yMorning = await Trip.create({
      tripCode: `TRP-B0${i + 1}-MOR-${yesterday.replace(/-/g, '')}`,
      bus: buses[i]._id,
      driver: drivers[i]._id,
      route: routes[i]._id,
      tripType: 'morning',
      scheduledDate: yesterday,
      scheduledStartTime: routes[i].morningStartTime,
      attendanceWindowStart: new Date(yesterdayDate.getTime() - 3600000),
      attendanceWindowEnd: new Date(yesterdayDate.getTime() + 14400000),
      status: 'completed',
      startedAt: new Date(yesterdayDate.getTime() - 1800000),
      endedAt: new Date(yesterdayDate.getTime() + 1800000),
      verifiedBoardedCount: i === 0 ? 4 : 3,
      currentOnboardCount: 0,
      totalExitedCount: i === 0 ? 3 : 3,
    });
    trips.push(yMorning);

    // Today scheduled morning trip (ready for Driver to Start Trip immediately!)
    const tMorning = await Trip.create({
      tripCode: `TRP-B0${i + 1}-MOR-${today.replace(/-/g, '')}`,
      bus: buses[i]._id,
      driver: drivers[i]._id,
      route: routes[i]._id,
      tripType: 'morning',
      scheduledDate: today,
      scheduledStartTime: routes[i].morningStartTime,
      attendanceWindowStart: windowOpen,
      attendanceWindowEnd: windowClose,
      status: 'scheduled',
    });
    trips.push(tMorning);

    // Today scheduled evening trip
    const tEvening = await Trip.create({
      tripCode: `TRP-B0${i + 1}-EVE-${today.replace(/-/g, '')}`,
      bus: buses[i]._id,
      driver: drivers[i]._id,
      route: routes[i]._id,
      tripType: 'evening',
      scheduledDate: today,
      scheduledStartTime: routes[i].eveningStartTime,
      attendanceWindowStart: windowOpen,
      attendanceWindowEnd: windowClose,
      status: 'scheduled',
    });
    trips.push(tEvening);
  }

  // 6. Sample Attendance & JourneyRecords for yesterday's completed trips (including 1 incomplete journey!)
  for (let sIdx = 0; sIdx < students.length; sIdx += 1) {
    const stu = students[sIdx];
    const busIndex = sIdx < 4 ? 0 : sIdx < 7 ? 1 : 2;
    const trip = trips[busIndex * 3]; // yesterday's completed morning trip

    const boardTime = new Date(yesterdayDate.getTime() - 1500000 + sIdx * 60000);
    await Attendance.create({
      student: stu._id,
      trip: trip._id,
      bus: buses[busIndex]._id,
      driver: drivers[busIndex]._id,
      route: routes[busIndex]._id,
      tripType: 'morning',
      date: yesterday,
      scanType: 'boarding',
      status: 'verified',
      verifiedAt: boardTime,
      qrTokenUsed: stu.qrTokenId,
    });

    // Leave student #2 (index 1) without exit verification to demonstrate Incomplete Journey detection
    if (sIdx === 1) {
      await JourneyRecord.create({
        student: stu._id,
        trip: trip._id,
        bus: buses[busIndex]._id,
        route: routes[busIndex]._id,
        date: yesterday,
        tripType: 'morning',
        stage: 'Onboard',
        boardingTime: boardTime,
        onboardTime: new Date(boardTime.getTime() + 120000),
        isIncompleteAlert: true,
        alertReason: 'Trip ended with boarding verified but no exit verification',
        flags: ['missing_exit_verification'],
      });
    } else {
      const exitTime = new Date(yesterdayDate.getTime() + 1500000);
      await Attendance.create({
        student: stu._id,
        trip: trip._id,
        bus: buses[busIndex]._id,
        driver: drivers[busIndex]._id,
        route: routes[busIndex]._id,
        tripType: 'morning',
        date: yesterday,
        scanType: 'exit',
        status: 'verified',
        verifiedAt: exitTime,
        qrTokenUsed: stu.qrTokenId,
      });

      await JourneyRecord.create({
        student: stu._id,
        trip: trip._id,
        bus: buses[busIndex]._id,
        route: routes[busIndex]._id,
        date: yesterday,
        tripType: 'morning',
        stage: 'Journey Completed',
        boardingTime: boardTime,
        onboardTime: new Date(boardTime.getTime() + 120000),
        exitTime,
        completionTime: exitTime,
        isIncompleteAlert: false,
      });
    }
  }

  // 7. Sample Inspection, DutyHour, GPS, Complaint, Notification
  await VehicleInspection.create({
    bus: buses[0]._id,
    driver: drivers[0]._id,
    checklist: {
      brakes: { ok: true, notes: 'Responsive' },
      tyres: { ok: true, notes: '35 PSI' },
      lights: { ok: true, notes: '' },
      mirrors: { ok: true, notes: '' },
      fuel: { ok: true, notes: '80% tank' },
      firstAidKit: { ok: true, notes: 'Stocked' },
      emergencyEquipment: { ok: true, notes: 'Extinguisher checked' },
    },
    overallStatus: 'passed',
    notes: 'All pre-trip safety checks passed.',
  });

  await DutyHour.create({
    driver: drivers[0]._id,
    bus: buses[0]._id,
    trip: trips[0]._id,
    dutyStartTime: trips[0].startedAt,
    dutyEndTime: trips[0].endedAt,
    tripDurationMinutes: 60,
    totalWorkingHours: 1.0,
    status: 'completed',
  });

  await GPSLocation.create({
    trip: trips[0]._id,
    bus: buses[0]._id,
    driver: drivers[0]._id,
    latitude: 13.0358,
    longitude: 77.597,
    speed: 34,
    isDeviation: false,
    deviationDistanceMeters: 12,
  });

  await Complaint.create({
    submittedBy: students[0].user,
    role: 'student',
    student: students[0]._id,
    bus: buses[0]._id,
    category: 'delay',
    subject: 'Morning pickup 5 mins delayed at Hebbal',
    description: 'Bus arrived 5 minutes after scheduled time due to flyover traffic.',
    priority: 'low',
    status: 'open',
  });

  await Notification.create({
    targetRole: 'all',
    title: 'Smart QR Boarding Enabled',
    message: 'Students must present their live dynamic QR pass from the Student Dashboard during morning and evening trips.',
    type: 'info',
  });

  await Notification.create({
    targetRole: 'admin',
    title: 'Incomplete Journey Alert (Yesterday)',
    message: 'Student Diya Patel has Boarding Verified without Exit Verification on TRP-B01-MOR.',
    type: 'journey',
  });

  return {
    students: students.length,
    drivers: drivers.length,
    buses: buses.length,
    routes: routes.length,
    trips: trips.length,
  };
}

async function seedIfEmpty() {
  const count = await User.countDocuments();
  if (count === 0) {
    const summary = await seedDatabase({ forceReset: false });
    console.log('Seeded sample college bus dataset:', summary);
  }
}

if (require.main === module) {
  const { connectDB, disconnectDB } = require('../config/db');
  connectDB()
    .then(() => seedDatabase({ forceReset: true }))
    .then((summary) => {
      console.log('Database reset & seeded successfully:', summary);
      return disconnectDB();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase, seedIfEmpty };
