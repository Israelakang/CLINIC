import type {
  Appointment,
  ClinicDatabase,
  ClinicSettings,
  Invoice,
  InvoiceLineItem,
  InvoiceStatus,
  Patient,
  ServiceItem,
  StaffMember,
} from '../src/types/clinic.ts';

function isoDate(v: string | null | undefined): string {
  if (!v) return '';
  return String(v).slice(0, 10);
}

const rawPatients: Array<{
  id: number;
  lastName: string;
  firstName: string;
  type: string | null;
  phone: number | null;
  email: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  zip: number | null;
  startDate: string | null;
  birthDate: string | null;
  notes: string | null;
}> = [
  { id: 1, lastName: 'White', firstName: 'Betty', type: null, phone: 3286147299, email: 'Betty.White@gmail.com', address: 'Ap #556-4411 Rutrum Street', city: 'Mobile', state: 'Alabama', zip: 35341, startDate: null, birthDate: null, notes: null },
  { id: 2, lastName: 'Richman', firstName: 'Dolores', type: null, phone: 3455894869, email: 'Dolores.Richman@gmail.com', address: '438-5218 Suspendisse Rd.', city: 'Racine', state: 'Wisconsin', zip: 69816, startDate: null, birthDate: null, notes: null },
  { id: 3, lastName: 'Fredders', firstName: 'Fred', type: 'Referral', phone: 3182548454, email: 'Fred@Fredders.com', address: '1234 Main St', city: 'Los Angeles', state: 'California', zip: 90232, startDate: '2022-01-15T00:00:00', birthDate: '1978-01-20T00:00:00', notes: 'Primary referral patient with recurring orthopedic checkups.' },
  { id: 4, lastName: 'James', firstName: 'John', type: null, phone: 3497730067, email: 'John.James@gmail.com', address: '6437 Mi Avenue', city: 'Sioux City', state: 'IA', zip: 95515, startDate: null, birthDate: null, notes: null },
  { id: 5, lastName: 'Perkns', firstName: 'Lisa', type: null, phone: 3617832508, email: 'Lisa.Perkins@gmail.com', address: 'Ap #785-6421 Nulla Rd.', city: 'Grand Island', state: 'Nebraska', zip: 75119, startDate: null, birthDate: null, notes: null },
  { id: 6, lastName: 'Badger', firstName: 'Mary', type: null, phone: 3652218440, email: 'Mary.Badger@gmail.com', address: 'Ap #989-7612 A Avenue', city: 'Boise', state: 'ID', zip: 18065, startDate: null, birthDate: null, notes: null },
  { id: 7, lastName: 'Smith', firstName: 'Nancy', type: null, phone: 3656677181, email: 'Nancy.Smith@gmail.com', address: '3365 Fermentum St.', city: 'Boston', state: 'Massachusetts', zip: 39456, startDate: null, birthDate: null, notes: null },
  { id: 8, lastName: 'Beach', firstName: 'Sandy', type: null, phone: 3767682976, email: 'Sandy.Beach@gmail.com', address: 'Ap #957-6656 Sed Rd.', city: 'Kenosha', state: 'WI', zip: 78200, startDate: null, birthDate: null, notes: null },
  { id: 9, lastName: 'Johnson', firstName: 'Fred', type: 'Walk-In', phone: null, email: null, address: null, city: null, state: null, zip: null, startDate: null, birthDate: null, notes: null },
  { id: 10, lastName: 'Johnson', firstName: 'Harry', type: 'Walk-In', phone: null, email: null, address: null, city: null, state: null, zip: null, startDate: null, birthDate: null, notes: null },
];

const rawStaff = [
  { id: 1, name: 'Dr. Fredders', phone: 3286147299, email: 'Fred.Fredders@gmail.com', address: 'P.O. Box 148, 1324 Iaculis Av.', city: 'Racine', state: 'MI', zip: 43119, notes: 'Orthopedic & trauma care lead.' },
  { id: 2, name: 'Dr. Davidson', phone: 3455894869, email: 'Dave.Davidson@gmail.com', address: 'P.O. Box 257, 6235 Pharetra Rd.', city: 'Wyoming', state: 'WY', zip: 59900, notes: 'General internal medicine.' },
  { id: 3, name: 'Dr. Parker', phone: 3488520913, email: 'Peter.Parker@gmail.com', address: '2646 Eu Rd.', city: 'Indianapolis', state: 'IN', zip: 59677, notes: 'Musculoskeletal & diagnostic imaging.' },
  { id: 4, name: 'Dr. Smith', phone: 3497730067, email: 'Mary.Smith@gmail.com', address: '106-1114 Interdum Road', city: 'South Bend', state: 'IN', zip: 43779, notes: 'Primary care & preventive medicine.' },
  { id: 5, name: 'Dr. Mason', phone: 3617832508, email: 'Mark.Mason@gmail.com', address: '662-4582 Porttitor Rd.', city: 'Oklahoma City', state: 'Oklahoma', zip: 53512, notes: 'Outpatient procedures & urgent care.' },
  { id: 6, name: 'Dr. Johnson', phone: 3652218440, email: 'Jack.Johnson@gmail.com', address: 'Ap #577-7501 Purus Street', city: 'San Francisco', state: 'CA', zip: 94940, notes: 'Rehabilitation & sports injury.' },
  { id: 7, name: 'Dr. Mathews', phone: 3656677181, email: 'Lisa.Mathews@gmail.com', address: 'P.O. Box 421, 5390 Ultrices Rd.', city: 'Pittsburgh', state: 'PA', zip: 61338, notes: 'Spine & back treatment specialist.' },
  { id: 8, name: 'Dr. Perkins', phone: 3767682976, email: 'Greg.Perkins@gmail.com', address: '560-6072 Luctus St.', city: 'Frederick', state: 'Maryland', zip: 96702, notes: 'Diagnostic evaluation & acute care.' },
  { id: 9, name: 'Dr. Withers', phone: 4060442480, email: 'Anita.Withers@gmail.com', address: 'P.O. Box 945, 3675 Ullamcorper Street', city: null, state: 'Wyoming', zip: 89637, notes: 'Family medicine & lab review.' },
  { id: 10, name: 'Dr. Hopkins', phone: 4105775808, email: 'Kay.Hopkins@gmail.com', address: '593-4880 Vitae St.', city: 'College', state: 'Alaska', zip: 99760, notes: 'Senior attending physician.' },
];

const rawServices: ServiceItem[] = [
  { id: 1, name: 'Evaluation', description: 'Complete Health Examination & Evaluation', duration: '01:00', cost: 100, price: 200 },
  { id: 2, name: 'Back Treatment', description: 'Treatment of back pain', duration: '00:45', cost: 150, price: 300 },
  { id: 3, name: 'x-Ray Film', description: 'Full x-ray and evaluation', duration: '00:30', cost: 250, price: 500 },
  { id: 4, name: 'Lab Work', description: 'Complete lab work and report', duration: '01:00', cost: 85, price: 170 },
  { id: 5, name: 'Prescribe', description: 'Prescribe medicine for treatment', duration: '00:30', cost: 45, price: 90 },
  { id: 6, name: 'Cast', description: 'Applied cast to broken limb', duration: '02:00', cost: 245, price: 490 },
  { id: 7, name: 'Stitches', description: 'Applied stitches to open wound', duration: '01:30', cost: 125, price: 250 },
];

const rawAppointments: Array<[number, number, string, string, string, string | null, string, string, string | null, string | null]> = [
  [1, 3, 'Fredders, Fred', '2022-07-13', '14:30', '04:00', 'Dr. Fredders', 'Stitches', 'Broken Leg', 'Put Cast on broken leg'],
  [2, 3, 'Fredders, Fred', '2022-07-13', '10:00', '01:00', 'Dr. Parker', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [3, 3, 'Fredders, Fred', '2022-07-11', '17:30', '01:30', 'Dr. Mathews', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [4, 6, 'Badger, Mary', '2022-07-13', '08:30', '03:00', 'Dr. Fredders', 'Prescribe', 'Neck Pain', 'Check neck'],
  [5, 5, 'Perkns, Lisa', '2022-07-11', '11:30', '02:00', 'Dr. Hopkins', 'Cast', 'Knee Pain', null],
  [7, 6, 'Badger, Mary', '2022-07-01', '14:30', '04:00', 'Dr. Parker', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [8, 8, 'Beach, Sandy', '2022-07-02', '09:30', '01:00', 'Dr. Mathews', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [9, 3, 'Fredders, Fred', '2022-07-03', '17:30', '01:30', 'Dr. Withers', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [10, 4, 'James, John', '2022-07-04', '09:00', '03:00', 'Dr. Hopkins', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [11, 5, 'Perkns, Lisa', '2022-07-05', '11:30', '02:00', 'Dr. Fredders', 'Cast', 'Knee Pain', null],
  [12, 2, 'Richman, Dolores', '2022-07-06', '09:30', '00:30', 'Dr. Parker', 'Lab Work', 'Fever', null],
  [13, 7, 'Smith, Nancy', '2022-07-07', '14:30', '04:00', 'Dr. Mathews', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [14, 1, 'White, Betty', '2022-07-08', '09:30', '01:00', 'Dr. Withers', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [15, 3, 'Fredders, Fred', '2022-07-09', '17:30', '01:30', 'Dr. Hopkins', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [16, 3, 'Fredders, Fred', '2022-07-10', '09:00', '03:00', 'Dr. Fredders', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [17, 3, 'Fredders, Fred', '2022-07-11', '11:30', '02:00', 'Dr. Parker', 'Cast', 'Knee Pain', null],
  [18, 6, 'Badger, Mary', '2022-07-12', '09:30', '00:30', 'Dr. Mathews', 'Lab Work', 'Fever', null],
  [19, 5, 'Perkns, Lisa', '2022-07-13', '14:30', '04:00', 'Dr. Withers', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [20, 2, 'Richman, Dolores', '2022-07-14', '09:30', '01:00', 'Dr. Hopkins', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [21, 6, 'Badger, Mary', '2022-07-15', '17:30', '01:30', 'Dr. Fredders', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [22, 8, 'Beach, Sandy', '2022-07-16', '09:00', '03:00', 'Dr. Parker', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [23, 3, 'Fredders, Fred', '2022-07-13', '13:00', '02:00', 'Dr. Mathews', 'Cast', 'Knee Pain', null],
  [24, 4, 'James, John', '2022-07-18', '09:30', '00:30', 'Dr. Withers', 'Lab Work', 'Fever', null],
  [25, 5, 'Perkns, Lisa', '2022-07-19', '14:30', '04:00', 'Dr. Hopkins', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [26, 2, 'Richman, Dolores', '2022-07-20', '09:30', '01:00', 'Dr. Fredders', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [27, 7, 'Smith, Nancy', '2022-07-01', '17:30', '01:30', 'Dr. Parker', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [28, 1, 'White, Betty', '2022-07-02', '09:00', '03:00', 'Dr. Mathews', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [29, 3, 'Fredders, Fred', '2022-07-03', '11:30', '02:00', 'Dr. Withers', 'Cast', 'Knee Pain', null],
  [30, 3, 'Fredders, Fred', '2022-07-04', '09:30', '00:30', 'Dr. Hopkins', 'Lab Work', 'Fever', null],
  [31, 3, 'Fredders, Fred', '2022-07-05', '14:30', '04:00', 'Dr. Fredders', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [32, 6, 'Badger, Mary', '2022-07-06', '09:30', '01:00', 'Dr. Parker', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [33, 5, 'Perkns, Lisa', '2022-07-07', '17:30', '01:30', 'Dr. Mathews', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [34, 2, 'Richman, Dolores', '2022-07-08', '09:00', '03:00', 'Dr. Withers', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [35, 6, 'Badger, Mary', '2022-07-09', '11:30', '02:00', 'Dr. Hopkins', 'Cast', 'Knee Pain', null],
  [36, 8, 'Beach, Sandy', '2022-07-10', '09:30', '00:30', 'Dr. Withers', 'Lab Work', 'Fever', null],
  [37, 3, 'Fredders, Fred', '2022-07-11', '14:30', '04:00', 'Dr. Parker', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [38, 4, 'James, John', '2022-07-01', '09:30', '01:00', 'Dr. Mathews', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [39, 5, 'Perkns, Lisa', '2022-07-02', '17:30', '01:30', 'Dr. Withers', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [40, 2, 'Richman, Dolores', '2022-07-03', '09:00', '03:00', 'Dr. Hopkins', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [41, 7, 'Smith, Nancy', '2022-07-03', '11:30', '02:00', 'Dr. Fredders', 'Cast', 'Knee Pain', null],
  [42, 1, 'White, Betty', '2022-07-10', '09:30', '00:30', 'Dr. Parker', 'Lab Work', 'Fever', null],
  [43, 5, 'Perkns, Lisa', '2022-07-04', '14:30', '04:00', 'Dr. Mathews', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [44, 2, 'Richman, Dolores', '2022-07-15', '09:30', '01:00', 'Dr. Withers', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [45, 6, 'Smith, Nancy', '2022-07-13', '17:30', '01:30', 'Dr. Hopkins', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [46, 1, 'White, Betty', '2022-07-13', '10:30', '03:00', 'Dr. Withers', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [47, 3, 'Fredders, Fred', '2022-07-06', '11:30', '02:00', 'Dr. Withers', 'Cast', 'Knee Pain', null],
  [48, 4, 'Fredders, Fred', '2022-07-14', '09:30', '00:30', 'Dr. Parker', 'Lab Work', 'Fever', null],
  [49, 5, 'Fredders, Fred', '2022-07-07', '14:30', '04:00', 'Dr. Parker', 'Evaluation', 'Broken Leg', 'Put Cast on broken leg'],
  [50, 2, 'Badger, Mary', '2022-07-12', '09:30', '01:00', 'Dr. Fredders', 'Back Treatment', 'Headaches', 'Medicine Prescribed'],
  [51, 7, 'Perkns, Lisa', '2022-07-08', '17:30', '01:30', 'Dr. Parker', 'Evaluation', 'Hand Pain', 'Test Notes'],
  [52, 1, 'Richman, Dolores', '2022-07-11', '09:00', '03:00', 'Dr. Parker', 'x-Ray Film', 'Neck Pain', 'Check neck'],
  [53, 2, 'Badger, Mary', '2022-07-09', '11:30', '02:00', 'Dr. Withers', 'Cast', 'Knee Pain', null],
  [54, 6, 'Beach, Sandy', '2022-07-11', '09:30', '00:30', 'Dr. Parker', 'Lab Work', 'Fever', null],
  [55, 3, 'Fredders, Fred', '2022-07-15', '09:00', '01:00', 'Dr. Mathews', 'Evaluation', 'Leg Pain', null],
  [56, 3, 'Fredders, Fred', '2022-07-10', '09:00', '01:00', 'Dr. Parker', 'Evaluation', null, null],
];

const rawInvoices: Array<[number, number | null, string, number, string, string, string, string | null, number, InvoiceStatus, string, number]> = [
  [1, 2, '2022-01-15', 3, 'Fredders, Fred', 'Dr. Mathews', 'Net 30', '2022-07-09', 400, 'Pending', 'Thank You', 3339],
  [2, 3, '2022-07-11', 3, 'Fredders, Fred', 'Dr. Davidson', 'Net 30', '2022-07-09', 0, 'Unpaid', 'Thank You', 210],
  [3, 4, '2022-07-11', 3, 'Badger, Mary', 'Dr. Parker', 'Net 30', '2022-07-09', 400, 'Part. Paid', 'Summer Promo', 525],
  [4, 6, '2022-05-12', 3, 'Richman, Dolores', 'Dr. Parker', 'Net 30', '2022-07-09', 178.5, 'Fully Paid', 'Thank You', 178.5],
  [5, 2, '2022-07-13', 3, 'Fredders, Fred', 'Dr. Fredders', 'Net 60', '2022-09-11', 1134, 'Fully Paid', 'Thank You', 1134],
  [6, 3, '2022-07-11', 3, 'Fredders, Fred', 'Dr. Parker', 'Net 15', '2022-07-26', 200, 'Part. Paid', 'Thank You', 273],
  [7, 4, '2022-07-13', 6, 'Badger, Mary', 'Dr. Mathews', 'Net 30', null, 0, 'Part. Paid', 'Thank You', 1541],
  [8, 5, '2022-07-11', 5, 'Perkns, Lisa', 'Dr. Withers', 'Net 60', null, 0, 'Pending', 'Thank You', 514.5],
  [9, 6, '2022-07-15', 2, 'Richman, Dolores', 'Dr. Hopkins', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 262.5],
  [10, 7, '2022-07-01', 6, 'Badger, Mary', 'Dr. Fredders', 'Net 15', null, 178.5, 'Part. Paid', 'Thank You', 966],
  [11, 8, '2022-07-02', 8, 'Beach, Sandy', 'Dr. Parker', 'Net 30', null, 0, 'Unpaid', 'Thank You', 735],
  [12, 9, '2022-02-15', 3, 'Fredders, Fred', 'Dr. Mathews', 'Net 60', '2022-07-14', 0, 'Unpaid', 'Thank You', 1417.5],
  [13, 10, '2022-07-04', 4, 'James, John', 'Dr. Withers', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 273],
  [14, 11, '2022-07-05', 5, 'Perkns, Lisa', 'Dr. Hopkins', 'Net 15', null, 0, 'Unpaid', 'Thank You', 262.5],
  [15, 12, '2022-07-06', 2, 'Richman, Dolores', 'Dr. Fredders', 'Net 30', null, 0, 'Unpaid', 'Thank You', 178.5],
  [16, 13, '2022-07-07', 7, 'Smith, Nancy', 'Dr. Parker', 'Net 60', null, 0, 'Unpaid', 'Thank You', 94.5],
  [17, 14, '2022-03-15', 1, 'White, Betty', 'Dr. Mathews', 'Net 30', null, 0, 'Pending', 'Thank You', 178.5],
  [18, 15, '2022-03-16', 3, 'Fredders, Fred', 'Dr. Withers', 'Net 30', null, 0, 'Unpaid', 'Thank You', 315],
  [19, 16, '2022-07-10', 3, 'Fredders, Fred', 'Dr. Hopkins', 'Net 30', null, 400, 'Part. Paid', 'Thank You', 693],
  [20, 17, '2022-07-11', 3, 'Fredders, Fred', 'Dr. Fredders', 'Net 15', '2022-07-26', 0, 'Unpaid', 'Thank You', 703.5],
  [21, 18, '2022-04-15', 6, 'Badger, Mary', 'Dr. Parker', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 787.5],
  [22, 19, '2022-04-16', 5, 'Perkns, Lisa', 'Dr. Mathews', 'Net 15', null, 0, 'Unpaid', 'Thank You', 304.5],
  [23, 20, '2022-07-14', 2, 'Richman, Dolores', 'Dr. Withers', 'Net 30', null, 0, 'Unpaid', 'Thank You', 493.5],
  [24, 21, '2022-07-15', 6, 'Badger, Mary', 'Dr. Hopkins', 'Net 60', null, 0, 'Unpaid', 'Thank You', 514.5],
  [25, 22, '2022-07-16', 8, 'Beach, Sandy', 'Dr. Fredders', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 262.5],
  [26, 23, '2022-07-17', 3, 'Fredders, Fred', 'Dr. Parker', 'Net 15', null, 700, 'Part. Paid', 'Thank You', 840],
  [27, 24, '2022-07-18', 4, 'James, John', 'Dr. Mathews', 'Net 30', null, 0, 'Unpaid', 'Thank You', 735],
  [28, 25, '2022-01-10', 5, 'Perkns, Lisa', 'Dr. Withers', 'Net 60', null, 0, 'Unpaid', 'Thank You', 1254],
  [29, 26, '2022-07-20', 2, 'Richman, Dolores', 'Dr. Hopkins', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 273],
  [30, 27, '2022-07-01', 7, 'Smith, Nancy', 'Dr. Fredders', 'Net 15', null, 0, 'Unpaid', 'Thank You', 262.5],
  [31, 28, '2022-07-02', 1, 'White, Betty', 'Dr. Parker', 'Net 30', null, 0, 'Unpaid', 'Thank You', 178.5],
  [32, 29, '2022-07-03', 3, 'Fredders, Fred', 'Dr. Mathews', 'Net 60', null, 0, 'Unpaid', 'Thank You', 94.5],
  [33, 30, '2022-07-04', 3, 'Fredders, Fred', 'Dr. Withers', 'Net 30', null, 0, 'Pending', 'Thank You', 178.5],
  [34, 31, '2022-07-05', 3, 'Fredders, Fred', 'Dr. Hopkins', 'Net 30', null, 0, 'Unpaid', 'Thank You', 315],
  [35, 32, '2022-07-06', 6, 'Badger, Mary', 'Dr. Fredders', 'Net 30', null, 400, 'Part. Paid', 'Thank You', 514.5],
  [36, 33, '2022-07-07', 5, 'Perkns, Lisa', 'Dr. Parker', 'Net 30', null, 0, 'Unpaid', 'Thank You', 525],
  [37, 34, '2022-07-08', 2, 'Richman, Dolores', 'Dr. Mathews', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 409.5],
  [38, 35, '2022-07-09', 6, 'Badger, Mary', 'Dr. Withers', 'Net 15', null, 0, 'Unpaid', 'Thank You', 304.5],
  [39, 36, '2022-07-10', 8, 'Beach, Sandy', 'Dr. Hopkins', 'Net 30', null, 0, 'Unpaid', 'Thank You', 493.5],
  [40, 37, '2022-07-11', 3, 'Fredders, Fred', 'Dr. Fredders', 'Net 60', null, 441, 'Fully Paid', 'Thank You', 441],
  [41, 38, '2022-07-01', 4, 'James, John', 'Dr. Parker', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 315],
  [42, 39, '2022-07-02', 5, 'Perkns, Lisa', 'Dr. Mathews', 'Net 15', null, 400, 'Part. Paid', 'Thank You', 514.5],
  [43, 40, '2022-07-03', 2, 'Richman, Dolores', 'Dr. Withers', 'Net 30', null, 0, 'Unpaid', 'Thank You', 525],
  [44, 41, '2022-07-03', 7, 'Smith, Nancy', 'Dr. Hopkins', 'Net 60', null, 0, 'Unpaid', 'Thank You', 787.5],
  [45, 21, '2022-07-15', 6, 'Badger, Mary', 'Dr. Hopkins', 'Due On Receipt', null, 0, 'Pending', 'Thank You', 304.5],
  [46, 22, '2022-07-16', 8, 'Beach, Sandy', 'Dr. Fredders', 'Net 15', null, 0, 'Unpaid', 'Thank You', 493.5],
  [47, 23, '2022-07-17', 3, 'Fredders, Fred', 'Dr. Parker', 'Net 30', '2022-08-16', 411, 'Part. Paid', 'Thank You', 703.5],
  [48, 24, '2022-07-18', 4, 'James, John', 'Dr. Mathews', 'Net 60', null, 0, 'Unpaid', 'Thank You', 787.5],
  [49, 25, '2022-07-19', 5, 'Perkns, Lisa', 'Dr. Withers', 'Net 30', null, 0, 'Pending', 'Thank You', 304.5],
  [50, 26, '2022-07-20', 2, 'Richman, Dolores', 'Dr. Hopkins', 'Net 30', null, 0, 'Unpaid', 'Thank You', 493.5],
  [51, 55, '2022-07-15', 3, 'Fredders, Fred', 'Dr. Mathews', 'Net 15', '2022-07-30', 200, 'Part. Paid', 'Summer Promo', 210],
];

const rawInvoiceItems: Array<[number, string, string, number, number]> = [
  [1, 'Back Treatment', 'Treatment of back pain', 1, 300],
  [1, 'Evaluation', 'Complete Health Examination & Evaluation', 1, 200],
  [1, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [1, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [1, 'Lab Work', 'Complete lab work and report', 1, 170],
  [1, 'Lab Work', 'Complete lab work and report', 1, 170],
  [1, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [1, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [1, 'x-Ray Film', 'Full x-ray and evaluation', 2, 500],
  [1, 'Lab Work', 'Complete lab work and report', 1, 170],
  [1, 'Stitches', 'Applied stitches to open wound', 1, 250],
  [2, 'Stitches', 'Applied stitches to open wound', 1, 250],
  [3, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [4, 'Lab Work', 'Complete lab work and report', 1, 170],
  [5, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [5, 'Cast', 'Applied cast to broken limb', 1, 490],
  [5, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [6, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [6, 'Lab Work', 'Complete lab work and report', 1, 170],
  [8, 'Cast', 'Applied cast to broken limb', 1, 490],
  [9, 'Stitches', 'Applied stitches to open wound', 1, 250],
  [10, 'Lab Work', 'Complete lab work and report', 1, 170],
  [10, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [10, 'Stitches', 'Applied stitches to open wound', 1, 250],
  [11, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [11, 'Evaluation', 'Complete Health Examination & Evaluation', 1, 200],
  [12, 'Lab Work', 'Complete lab work and report', 1, 170],
  [12, 'Prescribe', 'Prescribe medicine for treatment', 2, 90],
  [12, 'Stitches', 'Applied stitches to open wound', 4, 250],
  [13, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [13, 'Lab Work', 'Complete lab work and report', 1, 170],
  [14, 'Stitches', 'Applied stitches to open wound', 1, 250],
  [15, 'Lab Work', 'Complete lab work and report', 1, 170],
  [16, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [17, 'Lab Work', 'Complete lab work and report', 1, 170],
  [18, 'Back Treatment', 'Treatment of back pain', 1, 300],
  [19, 'Cast', 'Applied cast to broken limb', 1, 490],
  [19, 'Lab Work', 'Complete lab work and report', 1, 170],
  [20, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [20, 'Lab Work', 'Complete lab work and report', 1, 170],
  [21, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [21, 'Stitches', 'Applied stitches to open wound', 1, 250],
  [22, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [22, 'Evaluation', 'Complete Health Examination & Evaluation', 1, 200],
  [23, 'Back Treatment', 'Treatment of back pain', 1, 300],
  [23, 'Lab Work', 'Complete lab work and report', 1, 170],
  [26, 'Back Treatment', 'Treatment of back pain', 1, 300],
  [26, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [37, 'Back Treatment', 'Treatment of back pain', 1, 300],
  [37, 'Prescribe', 'Prescribe medicine for treatment', 1, 90],
  [40, 'Lab Work', 'Complete lab work and report', 1, 170],
  [40, 'Stitches', 'Applied stitches to open wound', 1, 250],
  [47, 'Lab Work', 'Complete lab work and report', 1, 170],
  [47, 'x-Ray Film', 'Full x-ray and evaluation', 1, 500],
  [51, 'Evaluation', 'Complete Health Examination & Evaluation', 1, 200],
];

export const defaultSettings: ClinicSettings = {
  clinicName: 'Clinic Manager',
  clinicPhone: '(555) 234-8910',
  clinicEmail: 'frontdesk@clinicmanager.local',
  clinicAddress: '1200 Medical Center Pkwy, Suite 300',
  currencySymbol: '₦',
  defaultTerms: 'Net 30',
};

export function createSeedDatabase(): ClinicDatabase {
  const patients: Patient[] = rawPatients.map((p) => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    type: p.type ?? '',
    phone: p.phone ? String(p.phone) : '',
    email: p.email ?? '',
    address: p.address ?? '',
    city: p.city ?? '',
    state: p.state ?? '',
    zip: p.zip ? String(p.zip) : '',
    startDate: isoDate(p.startDate),
    birthDate: isoDate(p.birthDate),
    notes: p.notes ?? '',
  }));

  const staff: StaffMember[] = rawStaff.map((s) => ({
    id: s.id,
    name: s.name,
    phone: s.phone ? String(s.phone) : '',
    email: s.email ?? '',
    address: s.address ?? '',
    city: s.city ?? '',
    state: s.state ?? '',
    zip: s.zip ? String(s.zip) : '',
    notes: s.notes ?? '',
  }));

  const services: ServiceItem[] = rawServices.map((srv) => ({ ...srv }));

  const appointments: Appointment[] = rawAppointments.map((a) => ({
    id: a[0],
    patientId: a[1],
    patientName: a[2],
    date: a[3],
    startTime: a[4],
    duration: a[5] ?? '01:00',
    staffName: a[6],
    serviceName: a[7],
    visitReason: a[8] ?? '',
    doctorNotes: a[9] ?? '',
  }));

  const itemsByInvoice = new Map<number, InvoiceLineItem[]>();
  rawInvoiceItems.forEach((row, idx) => {
    const invId = row[0];
    const list = itemsByInvoice.get(invId) ?? [];
    list.push({
      id: `seed-${invId}-${idx + 1}`,
      itemName: row[1],
      description: row[2],
      qty: row[3],
      unitPrice: row[4],
    });
    itemsByInvoice.set(invId, list);
  });

  const invoices: Invoice[] = rawInvoices.map((inv) => {
    const id = inv[0];
    const total = inv[11];
    const payments = inv[8];
    const balance = Math.max(0, Number((total - payments).toFixed(2)));
    return {
      id,
      appointmentId: inv[1],
      date: inv[2],
      patientId: inv[3],
      patientName: inv[4],
      staffName: inv[5],
      terms: inv[6],
      dueDate: inv[7] ?? '',
      payments,
      status: inv[9],
      footer: inv[10],
      total,
      balance,
      items: itemsByInvoice.get(id) ?? [],
    };
  });

  return {
    patients,
    staff,
    services,
    appointments,
    invoices,
    settings: { ...defaultSettings },
  };
}
