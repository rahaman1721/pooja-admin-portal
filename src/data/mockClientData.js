/**
 * mockClientData.js
 * Fallback seed data for Pooja Coconut Scan AI Admin Portal
 * Ensures beautiful, populated charts, maps, tables, and metrics in demo / offline mode.
 */

export const mockClientUsers = [
  {
    id: "USR-TN-101",
    userId: "USR-TN-101",
    name: "Murugan Selvam",
    email: "murugan.pollachi@poojacoconut.com",
    phone: "+91 98421 88210",
    role: "Farmer / Producer",
    location: "Pollachi, Tamil Nadu",
    lat: 10.6609,
    lng: 77.0048,
    rating: 4.9,
    isVerified: true,
    isActive: true,
    totalTrades: 48,
    createdAt: "2026-08-15T10:30:00Z",
    updatedAt: "2026-11-28T09:15:30Z"
  },
  {
    id: "USR-TN-102",
    userId: "USR-TN-102",
    name: "Kannan Oil Mills Ltd",
    email: "procurement@kannanoils.in",
    phone: "+91 94432 11904",
    role: "Mill Buyer / Processor",
    location: "Kangayam, Tamil Nadu",
    lat: 11.0055,
    lng: 77.5594,
    rating: 4.8,
    isVerified: true,
    isActive: true,
    totalTrades: 124,
    createdAt: "2026-07-10T08:00:00Z",
    updatedAt: "2026-11-28T09:40:00Z"
  },
  {
    id: "USR-KL-201",
    userId: "USR-KL-201",
    name: "K. R. Varghese",
    email: "varghese.copra@keralafarms.org",
    phone: "+91 97451 44520",
    role: "Cooperative Leader",
    location: "Kozhikode, Kerala",
    lat: 11.2588,
    lng: 75.7804,
    rating: 4.7,
    isVerified: true,
    isActive: true,
    totalTrades: 62,
    createdAt: "2026-09-01T11:20:00Z",
    updatedAt: "2026-11-28T08:50:00Z"
  },
  {
    id: "USR-KA-301",
    userId: "USR-KA-301",
    name: "Basavaraj Patil",
    email: "patil.agro@tumkurcoconuts.com",
    phone: "+91 99801 77312",
    role: "Copra Merchant",
    location: "Tiptur, Karnataka",
    lat: 13.2625,
    lng: 76.4786,
    rating: 4.3,
    isVerified: true,
    isActive: true,
    totalTrades: 35,
    createdAt: "2026-09-18T14:10:00Z",
    updatedAt: "2026-11-27T16:20:00Z"
  },
  {
    id: "USR-KL-202",
    userId: "USR-KL-202",
    name: "Malabar Bio-Refineries",
    email: "trade@malabarbio.com",
    phone: "+91 98950 33419",
    role: "Corporate Exporter",
    location: "Cochin, Kerala",
    lat: 9.9312,
    lng: 76.2673,
    rating: 5.0,
    isVerified: true,
    isActive: true,
    totalTrades: 210,
    createdAt: "2026-06-05T09:00:00Z",
    updatedAt: "2026-11-28T10:15:00Z"
  },
  {
    id: "USR-TN-103",
    userId: "USR-TN-103",
    name: "Senthil Kumar",
    email: "senthil.anicut@gmail.com",
    phone: "+91 98433 90812",
    role: "Farmer / Producer",
    location: "Coimbatore, Tamil Nadu",
    lat: 11.0168,
    lng: 76.9558,
    rating: 4.6,
    isVerified: true,
    isActive: true,
    totalTrades: 29,
    createdAt: "2026-10-02T12:00:00Z",
    updatedAt: "2026-11-28T11:00:00Z"
  }
];

export const mockClientTrades = [
  {
    id: "TRD-8821",
    buyer: "Kannan Oil Mills Ltd",
    seller: "Murugan Selvam",
    commodity: "Grade A Coconut Copra",
    quantityQuintals: 24.5,
    ratePerQuintal: 14200,
    totalAmount: 347900,
    escrowStatus: "HELD_IN_ESCROW",
    status: "IN_TRANSIT",
    dispatchDate: "2026-11-28",
    createdAt: "2026-11-28T09:15:00Z",
    updatedAt: "2026-11-28T09:30:00Z"
  },
  {
    id: "TRD-8822",
    buyer: "Malabar Bio-Refineries",
    seller: "K. R. Varghese",
    commodity: "Grade B Commercial Copra",
    quantityQuintals: 18.2,
    ratePerQuintal: 12600,
    totalAmount: 229320,
    escrowStatus: "RELEASED_TO_FARMER",
    status: "COMPLETED",
    dispatchDate: "2026-11-27",
    createdAt: "2026-11-27T10:00:00Z",
    updatedAt: "2026-11-28T08:00:00Z"
  },
  {
    id: "TRD-8823",
    buyer: "Shree Krishna Oil Expellers",
    seller: "Basavaraj Patil",
    commodity: "Grade C Copra (Raw)",
    quantityQuintals: 32.0,
    ratePerQuintal: 9800,
    totalAmount: 313600,
    escrowStatus: "DISPUTED_LOCKED",
    status: "DISPUTED",
    dispatchDate: "2026-11-26",
    createdAt: "2026-11-26T14:30:00Z",
    updatedAt: "2026-11-27T16:20:00Z"
  },
  {
    id: "TRD-8824",
    buyer: "Kannan Oil Mills Ltd",
    seller: "Senthil Kumar",
    commodity: "Grade A Extra Virgin Batch",
    quantityQuintals: 45.0,
    ratePerQuintal: 14600,
    totalAmount: 657000,
    escrowStatus: "RELEASED_TO_FARMER",
    status: "COMPLETED",
    dispatchDate: "2026-11-25",
    createdAt: "2026-11-25T11:00:00Z",
    updatedAt: "2026-11-26T15:00:00Z"
  },
  {
    id: "TRD-8825",
    buyer: "Malabar Bio-Refineries",
    seller: "Murugan Selvam",
    commodity: "Grade A Organic Matured Copra",
    quantityQuintals: 30.0,
    ratePerQuintal: 14500,
    totalAmount: 435000,
    escrowStatus: "RELEASED_TO_FARMER",
    status: "COMPLETED",
    dispatchDate: "2026-11-24",
    createdAt: "2026-11-24T09:00:00Z",
    updatedAt: "2026-11-25T14:00:00Z"
  }
];

export const mockClientInspections = [
  {
    id: "INSP-8901",
    lotId: "LOT-PL-2026-01",
    farmerName: "Murugan Selvam",
    location: "Pollachi, Tamil Nadu",
    grade: "Grade A",
    moisture: 5.8,
    oilContent: 68.2,
    defectRate: 1.2,
    defectsCount: 5,
    sampleSize: 420,
    confidence: 0.984,
    status: "APPROVED",
    createdAt: "2026-11-28T09:15:30Z"
  },
  {
    id: "INSP-8902",
    lotId: "LOT-KZ-2026-04",
    farmerName: "K. R. Varghese",
    location: "Kozhikode, Kerala",
    grade: "Grade B",
    moisture: 7.4,
    oilContent: 63.8,
    defectRate: 4.8,
    defectsCount: 15,
    sampleSize: 310,
    confidence: 0.941,
    status: "APPROVED",
    createdAt: "2026-11-28T09:42:10Z"
  },
  {
    id: "INSP-8903",
    lotId: "LOT-TK-2026-09",
    farmerName: "Basavaraj Patil",
    location: "Tumkur, Karnataka",
    grade: "Grade C",
    moisture: 11.2,
    oilContent: 56.4,
    defectRate: 14.5,
    defectsCount: 81,
    sampleSize: 560,
    confidence: 0.912,
    status: "FLAGGED_FOR_REVIEW",
    createdAt: "2026-11-28T10:05:45Z"
  },
  {
    id: "INSP-8904",
    lotId: "LOT-KY-2026-12",
    farmerName: "Senthil Kumar",
    location: "Kangayam, Tamil Nadu",
    grade: "Grade A",
    moisture: 5.2,
    oilContent: 69.5,
    defectRate: 0.8,
    defectsCount: 6,
    sampleSize: 780,
    confidence: 0.991,
    status: "APPROVED",
    createdAt: "2026-11-28T10:30:00Z"
  }
];

export const mockClientDisputes = [
  {
    id: "DSP-304",
    tradeId: "TRD-8823",
    buyer: "Shree Krishna Oil Expellers",
    seller: "Basavaraj Patil",
    claimedAmount: 313600,
    reason: "Moisture content measured at 11.2%, exceeding agreed 8.0% contract threshold.",
    status: "UNDER_MEDIATION",
    createdAt: "2026-11-27T16:20:00Z"
  }
];
