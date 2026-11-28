const mockScans = [
  {
    id: "SCN-2026-8901",
    farmerId: "FARM-TN-042",
    farmerName: "Murugan Selvam",
    location: "Pollachi, Tamil Nadu",
    batchSizeQuintals: 24.5,
    nutsCount: 4200,
    scanTimestamp: "2026-11-28T09:15:30Z",
    aiGrade: "Grade A",
    aiConfidence: 0.984,
    moisturePercent: 5.8,
    oilContentIndex: 68.2,
    defectRate: 1.2,
    defects: { fungal: 0.2, immature: 0.5, brokenShell: 0.5 },
    status: "APPROVED",
    imageUrl: "/assets/coconut_batch_01.jpg",
    verifiedBy: "AI Vision v4.2"
  },
  {
    id: "SCN-2026-8902",
    farmerId: "FARM-KL-118",
    farmerName: "K. R. Varghese",
    location: "Kozhikode, Kerala",
    batchSizeQuintals: 18.2,
    nutsCount: 3100,
    scanTimestamp: "2026-11-28T09:42:10Z",
    aiGrade: "Grade B",
    aiConfidence: 0.941,
    moisturePercent: 7.4,
    oilContentIndex: 63.8,
    defectRate: 4.8,
    defects: { fungal: 1.8, immature: 2.1, brokenShell: 0.9 },
    status: "APPROVED",
    imageUrl: "/assets/coconut_batch_02.jpg",
    verifiedBy: "AI Vision v4.2"
  },
  {
    id: "SCN-2026-8903",
    farmerId: "FARM-KA-076",
    farmerName: "Basavaraj Patil",
    location: "Tumkur, Karnataka",
    batchSizeQuintals: 32.0,
    nutsCount: 5600,
    scanTimestamp: "2026-11-28T10:05:45Z",
    aiGrade: "Grade C",
    aiConfidence: 0.912,
    moisturePercent: 11.2,
    oilContentIndex: 56.4,
    defectRate: 14.5,
    defects: { fungal: 6.2, immature: 5.1, brokenShell: 3.2 },
    status: "UNDER_REVIEW",
    imageUrl: "/assets/coconut_batch_03.jpg",
    verifiedBy: "Inspector Required"
  },
  {
    id: "SCN-2026-8904",
    farmerId: "FARM-TN-105",
    farmerName: "Senthil Kumar",
    location: "Kangayam, Tamil Nadu",
    batchSizeQuintals: 45.0,
    nutsCount: 7800,
    scanTimestamp: "2026-11-28T10:30:00Z",
    aiGrade: "Grade A",
    aiConfidence: 0.991,
    moisturePercent: 5.2,
    oilContentIndex: 69.5,
    defectRate: 0.8,
    defects: { fungal: 0.1, immature: 0.4, brokenShell: 0.3 },
    status: "APPROVED",
    imageUrl: "/assets/coconut_batch_04.jpg",
    verifiedBy: "AI Vision v4.2"
  },
  {
    id: "SCN-2026-8905",
    farmerId: "FARM-AP-033",
    farmerName: "Venkata Rao",
    location: "East Godavari, Andhra Pradesh",
    batchSizeQuintals: 28.6,
    nutsCount: 4900,
    scanTimestamp: "2026-11-28T11:12:18Z",
    aiGrade: "Grade B",
    aiConfidence: 0.935,
    moisturePercent: 6.9,
    oilContentIndex: 64.1,
    defectRate: 3.6,
    defects: { fungal: 1.2, immature: 1.6, brokenShell: 0.8 },
    status: "APPROVED",
    imageUrl: "/assets/coconut_batch_05.jpg",
    verifiedBy: "AI Vision v4.2"
  }
];

const mockTrades = [
  {
    id: "TRD-8821",
    buyer: "Kannan Oil Mills Ltd",
    seller: "Murugan Selvam (Farmer)",
    commodity: "Grade A Coconut Copra",
    quantityQuintals: 24.5,
    ratePerQuintal: 14200,
    totalAmount: 347900,
    escrowStatus: "HELD_IN_ESCROW",
    dispatchDate: "2026-11-28",
    deliveryStatus: "IN_TRANSIT",
    paymentMode: "Razorpay Virtual Account"
  },
  {
    id: "TRD-8822",
    buyer: "Malabar Bio-Refineries",
    seller: "K. R. Varghese (Farmer)",
    commodity: "Grade B Commercial Copra",
    quantityQuintals: 18.2,
    ratePerQuintal: 12600,
    totalAmount: 229320,
    escrowStatus: "RELEASED_TO_FARMER",
    dispatchDate: "2026-11-27",
    deliveryStatus: "DELIVERED_AND_CONFIRMED",
    paymentMode: "Instant UPI Payout"
  },
  {
    id: "TRD-8823",
    buyer: "Shree Krishna Oil Expellers",
    seller: "Basavaraj Patil (Farmer)",
    commodity: "Grade C Copra (Raw)",
    quantityQuintals: 32.0,
    ratePerQuintal: 9800,
    totalAmount: 313600,
    escrowStatus: "DISPUTED_LOCKED",
    dispatchDate: "2026-11-26",
    deliveryStatus: "DISPUTE_RAISED",
    paymentMode: "Escrow Hold"
  }
];

const mockDisputes = [
  {
    id: "DSP-304",
    tradeId: "TRD-8823",
    complainant: "Shree Krishna Oil Expellers (Buyer)",
    respondent: "Basavaraj Patil (Seller)",
    reason: "Moisture content measured at 11.2%, exceeding agreed 8.0% contract threshold.",
    claimedAmount: 313600,
    proposedResolution: "Apply 8% price discount (₹25,088 penalty) or return batch.",
    evidenceImages: ["/assets/dispute_moisture_meter.jpg", "/assets/dispute_lot_photo.jpg"],
    status: "UNDER_MEDIATION",
    createdAt: "2026-11-27T16:20:00Z"
  }
];

const mockUsers = [
  { id: "USR-001", name: "Murugan Selvam", role: "Farmer", phone: "+91 98421 XXXXX", location: "Pollachi, TN", kycStatus: "VERIFIED", totalSales: "₹18,42,000", trustScore: 98 },
  { id: "USR-002", name: "Kannan Oil Mills", role: "Mill Buyer", phone: "+91 94432 XXXXX", location: "Kangayam, TN", kycStatus: "VERIFIED", totalPurchases: "₹84,10,000", trustScore: 99 },
  { id: "USR-003", name: "K. R. Varghese", role: "Farmer", phone: "+91 97451 XXXXX", location: "Kozhikode, KL", kycStatus: "VERIFIED", totalSales: "₹12,80,000", trustScore: 95 },
  { id: "USR-004", name: "Malabar Bio-Refineries", role: "Corporate Trader", phone: "+91 98950 XXXXX", location: "Cochin, KL", kycStatus: "VERIFIED", totalPurchases: "₹1,24,00,000", trustScore: 100 },
  { id: "USR-005", name: "Basavaraj Patil", role: "Farmer", phone: "+91 99801 XXXXX", location: "Tumkur, KA", kycStatus: "PENDING_REVERIFICATION", totalSales: "₹6,40,000", trustScore: 82 }
];

module.exports = {
  mockScans,
  mockTrades,
  mockDisputes,
  mockUsers
};
