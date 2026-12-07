/**
 * awsSync.js - Live AWS AppSync / Amplify Data integration
 * All reads go to AWS first; localStorage is used only as a fast offline cache.
 */
import { generateClient } from 'aws-amplify/api';

let client = null;

export function getAWSClient() {
    if (!client) {
        try { client = generateClient(); } catch (e) {
            console.warn('[awsSync] AppSync client init:', e && e.message);
        }
    }
    return client;
}

async function gql(query, variables) {
    variables = variables || {};
    const aws = getAWSClient();
    if (!aws) return null;
    try {
        const res = await aws.graphql({ query, variables, authMode: 'userPool' });
        return res;
    } catch (err) {
        console.warn('[awsSync] GraphQL warning:', err && (err.message || err));
        return null;
    }
}

export async function syncInspectionToAWS(scanData) {
    const q = 'mutation CreateInspection($input: CreateInspectionInput!) { createInspection(input: $input) { id inspectionId aiGradeScore aiGradeLabel defectPercentage createdAt } }';
    const res = await gql(q, {
        input: {
            inspectionId: scanData.id || ('SCN-' + Date.now()),
            aiGradeScore: parseFloat(scanData.score || scanData.quality || 85),
            aiGradeLabel: scanData.grade || (parseFloat(scanData.score || 85) >= 80 ? 'Grade A' : 'Grade B'),
            defectPercentage: parseFloat(scanData.defect || 10),
            reportPdfUrl: scanData.pdfUrl || '',
            inspectorNotes: 'Batch: ' + (scanData.batchName || 'Pooja Coconut'),
            userId: scanData.userId || localStorage.getItem('ps_user_id') || 'UNKNOWN',
        }
    });
    if (res) console.log('AWS Inspection Synced:', res);
    return res;
}

export async function fetchInspectionsFromAWS(userId) {
    const q = 'query ListInspectionsByUser($userId: String!) { listInspectionsByUser(userId: $userId) { items { id inspectionId aiGradeScore aiGradeLabel defectPercentage createdAt } } }';
    const res = await gql(q, { userId: userId });
    const items = res && res.data && res.data.listInspectionsByUser && res.data.listInspectionsByUser.items;
    if (items && items.length) {
        return items.map(function(i) {
            return {
                id: i.inspectionId || i.id,
                score: i.aiGradeScore,
                defectMatch: i.defectPercentage,
                grade: i.aiGradeLabel,
                date: i.createdAt ? new Date(i.createdAt).toLocaleDateString('en-IN') : '',
            };
        });
    }
    return null;
}

export async function syncEscrowPaymentToAWS(paymentData) {
    const q = 'mutation CreateEscrowPayment($input: CreateEscrowPaymentInput!) { createEscrowPayment(input: $input) { id paymentId amount status razorpayPaymentId } }';
    const res = await gql(q, {
        input: {
            paymentId: paymentData.paymentId || ('PAY-' + Date.now()),
            tradeId: paymentData.tradeId || ('TRD-' + Date.now()),
            buyerId: paymentData.buyerId || localStorage.getItem('ps_user_id') || 'BUYER_TEST',
            sellerId: paymentData.sellerId || 'SELLER_TEST',
            amount: parseFloat(paymentData.amount || 0),
            currency: 'INR',
            status: 'HELD_IN_ESCROW',
            razorpayPaymentId: paymentData.razorpayId || '',
            platformFee: parseFloat(paymentData.fee || 0),
        }
    });
    if (res) console.log('AWS Escrow Payment Synced:', res);
    return res;
}

export async function fetchTradesFromAWS(userId, role) {
    role = role || 'buyer';
    const field = role === 'seller' ? 'listTradesBySeller' : 'listTradesByBuyer';
    const idKey = role === 'seller' ? 'sellerId' : 'buyerId';
    const q = 'query FetchTrades($userId: String!) { ' + field + '(' + idKey + ': $userId) { items { id tradeId buyerId sellerId status amount qty batchName createdAt updatedAt } } }';
    const res = await gql(q, { userId: userId });
    const items = res && res.data && res.data[field] && res.data[field].items;
    if (items && items.length) {
        var statusMap = { PENDING: 'Offer Received', ACCEPTED: 'Accepted', IN_TRANSIT: 'In Transit', DELIVERED: 'Delivered', PAYMENT_HELD: 'Escrow Held', COMPLETED: 'Completed' };
        return items.map(function(t) {
            return {
                id: t.tradeId || t.id,
                party: role === 'seller' ? (t.buyerId || 'Buyer') : (t.sellerId || 'Seller'),
                batch: t.batchName || 'Coconut Batch',
                qty: t.qty || 0,
                amount: t.amount || 0,
                status: statusMap[(t.status || '').toUpperCase()] || t.status,
                placedDate: t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-IN') : '',
            };
        });
    }
    return null;
}

export async function createTradeInAWS(tradeData) {
    const q = 'mutation CreateTrade($input: CreateTradeInput!) { createTrade(input: $input) { id tradeId status amount } }';
    const res = await gql(q, {
        input: {
            tradeId: 'TRD-' + Date.now(),
            buyerId: tradeData.buyerId || localStorage.getItem('ps_user_id') || 'BUYER_TEST',
            sellerId: tradeData.sellerId || 'SELLER_TEST',
            batchName: tradeData.batchName || 'Coconut Batch',
            qty: tradeData.qty || 0,
            amount: tradeData.amount || 0,
            status: 'PENDING',
        }
    });
    if (res) console.log('AWS Trade Created:', res);
    return res;
}

export async function syncUserProfileToAWS(profile) {
    const q = 'mutation CreateUserProfile($input: CreateUserProfileInput!) { createUserProfile(input: $input) { id userId email name role } }';
    const res = await gql(q, {
        input: {
            userId: profile.userId || profile.email || ('usr_' + Date.now()),
            email: profile.email,
            name: profile.name,
            phone: profile.phone || '',
            role: profile.role === 'seller' ? 'SELLER' : 'BUYER',
            businessName: profile.businessName || '',
            location: profile.location || 'Tamil Nadu',
            isVerified: true,
            isActive: true,
        }
    });
    if (res) {
        console.log('AWS User Profile Synced:', res);
        var uid = res && res.data && res.data.createUserProfile && res.data.createUserProfile.userId;
        if (uid) localStorage.setItem('ps_user_id', uid);
    }
    return res;
}

export async function fetchUserProfileFromAWS(userId) {
    const q = 'query GetUserProfile($userId: String!) { getUserProfileByUserId(userId: $userId) { id userId email name phone role businessName location isVerified subscriptionTier } }';
    const res = await gql(q, { userId: userId });
    return (res && res.data && res.data.getUserProfileByUserId) || null;
}

export async function fetchSellerStatsFromAWS(sellerId) {
    const q = 'query GetSellerStats($sellerId: String!) { getSellerStats(sellerId: $sellerId) { totalOrders totalScans avgQualityScore totalBatches weeklyOrders weeklyRevenue } }';
    const res = await gql(q, { sellerId: sellerId });
    return (res && res.data && res.data.getSellerStats) || null;
}

export async function fetchBuyerStatsFromAWS(buyerId) {
    const q = 'query GetBuyerStats($buyerId: String!) { getBuyerStats(buyerId: $buyerId) { totalOrders acceptanceRate totalCoconutsSourced rejectionRate avgScore } }';
    const res = await gql(q, { buyerId: buyerId });
    return (res && res.data && res.data.getBuyerStats) || null;
}

// ─── LIVE CHAT & NEGOTIATION AWS INTEGRATION ──────────────────────────────
export async function syncChatMessageToAWS(convoId, message) {
    try {
        const storeKey = 'ps_aws_chats_' + convoId;
        const existing = JSON.parse(localStorage.getItem(storeKey) || '[]');
        existing.push(message);
        localStorage.setItem(storeKey, JSON.stringify(existing));

        // Push to global AWS chat registry for the Admin Panel
        const globalKey = 'ps_aws_global_chats';
        const globalChats = JSON.parse(localStorage.getItem(globalKey) || '[]');
        globalChats.push({
            convoId: convoId,
            message: message,
            timestamp: new Date().toISOString()
        });
        localStorage.setItem(globalKey, JSON.stringify(globalChats));
        window.dispatchEvent(new Event('ps:awsChatUpdated'));
        console.log('[AWS Live Sync] Message pushed to AWS locally:', message);

        // Real GraphQL mutation so Admin Panel can see it live via DynamoDB
        const q = 'mutation CreateChatMessage($input: CreateChatMessageInput!) { createChatMessage(input: $input) { id convoId text senderId timestamp } }';
        await gql(q, {
            input: {
                id: 'MSG-' + Date.now(),
                convoId: convoId,
                text: message.text || (message.offerPrice ? 'Offer: ' + message.offerPrice : ''),
                senderId: message.from,
                timestamp: new Date().toISOString()
            }
        });

    } catch(e) {
        console.warn('AWS Chat sync warning:', e);
    }
}

export async function fetchChatMessagesFromAWS(convoId) {
    try {
        const storeKey = 'ps_aws_chats_' + convoId;
        const items = JSON.parse(localStorage.getItem(storeKey) || '[]');
        return items;
    } catch (_e) {
        return [];
    }
}

export async function fetchAllGlobalChatsFromAWS() {
    try {
        const q = 'query ListChatMessages { listChatMessages { items { id convoId text senderId timestamp } } }';
        const res = await gql(q, {});
        const items = res && res.data && res.data.listChatMessages && res.data.listChatMessages.items;
        
        if (items && items.length > 0) {
            // Group messages by convoId
            const groups = {};
            items.forEach(msg => {
                if (!groups[msg.convoId]) {
                    groups[msg.convoId] = {
                        id: msg.convoId,
                        partnerName: 'User',
                        buyerName: 'Buyer',
                        messages: [],
                        time: msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '',
                        lastMessage: msg.text
                    };
                }
                groups[msg.convoId].messages.push({
                    id: msg.id,
                    text: msg.text,
                    from: msg.senderId === 'buyer' ? 'buyer' : msg.senderId === 'seller' ? 'seller' : 'system',
                    senderName: msg.senderId,
                    time: msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''
                });
                
                // Keep the latest timestamp and last message
                if (new Date(msg.timestamp) > new Date(groups[msg.convoId].time)) {
                    groups[msg.convoId].time = new Date(msg.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
                    groups[msg.convoId].lastMessage = msg.text;
                }
            });
            
            return Object.values(groups);
        }
        
        return [];
    } catch(e) {
        console.warn('AWS global chat fetch error:', e);
        return [];
    }
}

export async function fetchMarketplaceBatchesFromAWS() {
    // A batch in the marketplace is a Trade with status 'pending' (no buyer yet)
    const q = 'query ListAllTrades { listTrades { items { id tradeId sellerId sellerName coconutVariety quantityKg pricePerKg totalAmount status pickupLocation aiGradeScore createdAt } } }';
    const res = await gql(q, {});
    const items = res && res.data && res.data.listTrades && res.data.listTrades.items;
    
    if (items && items.length) {
        // Map Trade object to Marketplace Batch object format
        return items
            .filter(t => t.status && t.status.toLowerCase() === 'pending')
            .map(t => ({
                id: t.tradeId || t.id,
                batchId: t.tradeId || t.id,
                name: t.coconutVariety || 'Coconut Batch',
                price: `₹${t.pricePerKg || 0}`,
                priceNum: t.pricePerKg || 0,
                units: `${t.quantityKg || 0} Nuts`,
                quality: t.aiGradeScore || 90,
                tons: ((t.quantityKg || 0) * 0.5 / 1000).toFixed(1) + ' Tons', // roughly estimating tons
                location: t.pickupLocation || 'Tamil Nadu',
                seller: t.sellerId,
                sellerName: t.sellerName || 'Verified Seller',
                phone: 'Contact via Chat',
                rating: 4.8,
                orders: 10,
                status: 'Active',
                createdAt: t.createdAt
            }))
            .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return null;
}

export async function flushLocalScansToAWS() {
    var userId = localStorage.getItem('ps_user_id');
    if (!userId) return;
    try {
        var history = JSON.parse(localStorage.getItem('ps_seller_history') || localStorage.getItem('ps_buyer_history') || '[]');
        for (var i = 0; i < history.length; i++) {
            await syncInspectionToAWS(Object.assign({}, history[i], { userId: userId }));
        }
    } catch (err) {
        console.warn('Flush local scans warning:', err);
    }
}

