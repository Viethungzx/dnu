import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { appendMessage, getMessages, initializeStore } from './store.js';
import { createProduct, getProducts, initializeProducts, PRODUCT_CATEGORIES } from './products.js';

const PORT = Number(process.env.PORT || 3001);
const app = express();
const server = http.createServer(app);
const uploadsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_ORIGIN || true },
  maxHttpBufferSize: 1e6
});

const conversations = [
  {
    id: 'order-1001',
    orderCode: 'Đơn #DH1001',
    customer: { id: 'customer-minhanh', name: 'Minh Anh' },
    seller: { id: 'seller-tiem-moc', name: 'Tiệm Mộc' },
    product: 'Kệ gỗ sồi · 890.000đ',
    status: 'Đang trao đổi'
  },
  {
    id: 'order-1002',
    orderCode: 'Đơn #DH1002',
    customer: { id: 'customer-hoangnam', name: 'Hoàng Nam' },
    seller: { id: 'seller-nhacuamay', name: 'Nhà Của Mây' },
    product: 'Đèn bàn tối giản · 420.000đ',
    status: 'Chờ xác nhận'
  },
  {
    id: 'order-1003',
    orderCode: 'Đơn #DH1003',
    customer: { id: 'customer-lanphuong', name: 'Lan Phương' },
    seller: { id: 'seller-bepnho', name: 'Bếp Nhỏ' },
    product: 'Combo cuối tuần · 315.000đ',
    status: 'Đang chuẩn bị'
  }
];

app.use(express.json({ limit: '100kb' }));
app.use('/uploads', express.static(uploadsDir, {
  maxAge: '1d',
  setHeaders: (response) => response.setHeader('X-Content-Type-Options', 'nosniff')
}));

const uploadExtensions = {
  'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
  'image/gif': '.gif', 'image/avif': '.avif', 'image/heic': '.heic', 'image/heif': '.heif',
  'video/mp4': '.mp4', 'video/webm': '.webm', 'video/quicktime': '.mov',
  'video/x-m4v': '.m4v', 'video/3gpp': '.3gp'
};

const productUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadsDir),
    filename: (_req, file, callback) => {
      const extension = uploadExtensions[file.mimetype] || '.bin';
      callback(null, crypto.randomUUID() + extension);
    }
  }),
  limits: { files: 30, fileSize: 150 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (uploadExtensions[file.mimetype]) callback(null, true);
    else callback(new Error('Định dạng tệp không được hỗ trợ. Hãy chọn JPG, PNG, WEBP, GIF, AVIF, HEIC, MP4, WEBM hoặc MOV.'));
  }
});

app.post('/api/uploads', (req, res) => {
  if (req.headers['x-user-role'] !== 'seller') {
    return res.status(403).json({ error: 'Chỉ người bán mới được tải ảnh/video.' });
  }

  productUpload.array('files', 30)(req, res, (error) => {
    if (error) {
      return res.status(400).json({ error: error.message || 'Tải tệp lên thất bại.' });
    }

    const uploaded = req.files || [];
    const tooLargeImage = uploaded.find((file) => file.mimetype.startsWith('image/') && file.size > 10 * 1024 * 1024);
    const totalSize = uploaded.reduce((sum, file) => sum + file.size, 0);
    if (tooLargeImage || totalSize > 250 * 1024 * 1024) {
      uploaded.forEach((file) => { try { fs.unlinkSync(file.path); } catch {} });
      return res.status(400).json({
        error: tooLargeImage ? 'Mỗi ảnh không được vượt quá 10 MB.' : 'Tổng dung lượng tệp trong một tin đăng tối đa 250 MB.'
      });
    }

    res.json({
      files: uploaded.map((file) => ({
        url: '/uploads/' + file.filename,
        name: path.basename(file.originalname).slice(0, 120),
        type: file.mimetype.startsWith('image/') ? 'image' : 'video',
        size: file.size
      }))
    });
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'customer-seller-chat', realtime: true });
});

app.get('/api/conversations', (_req, res) => {
  res.json(conversations);
});

app.get('/api/products', async (req, res) => {
  try {
    const category = String(req.query.category || '');
    const products = await getProducts();
    res.json(category ? products.filter((product) => product.category === category) : products);
  } catch (error) {
    console.error('Lỗi tải sản phẩm:', error);
    res.status(500).json({ error: 'Không thể tải danh sách sản phẩm.' });
  }
});

app.post('/api/products', async (req, res) => {
  const {
    category, categoryPath, title, price, description,
    shippingAddress, contact, condition, media, seller
  } = req.body || {};

  if (!seller || seller.role !== 'seller' || !String(seller.name || '').trim() || !String(seller.id || '').trim()) {
    return res.status(403).json({ error: 'Chỉ tài khoản người bán mới được đăng sản phẩm.' });
  }
  if (!PRODUCT_CATEGORIES.includes(category)) {
    return res.status(400).json({ error: 'Danh mục không hợp lệ.' });
  }

  const cleanTitle = String(title || '').trim();
  const cleanDescription = String(description || '').trim();
  const cleanShipping = String(shippingAddress || '').trim();
  const cleanContact = String(contact || '').trim();
  const cleanCondition = String(condition || '').trim();
  const numericPrice = Number(price);
  const validConditions = ['Mới', 'Như mới', 'Tốt', 'Trung bình', 'Kém'];
  const contactIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanContact) ||
    /^(0|\+84)\d{9}$/.test(cleanContact.replace(/[\s.\-]/g, ''));

  if (cleanTitle.length < 10 || cleanTitle.length > 90) {
    return res.status(400).json({ error: 'Tên sản phẩm phải từ 10 đến 90 ký tự.' });
  }
  if (!Number.isSafeInteger(numericPrice) || numericPrice <= 0 || numericPrice > 1_000_000_000_000) {
    return res.status(400).json({ error: 'Giá bán phải là số nguyên lớn hơn 0.' });
  }
  if (cleanDescription.length < 20 || cleanDescription.length > 3000) {
    return res.status(400).json({ error: 'Mô tả sản phẩm cần từ 20 đến 3.000 ký tự.' });
  }
  if (!cleanShipping || cleanShipping.length > 180) {
    return res.status(400).json({ error: 'Vui lòng nhập địa chỉ hoặc hình thức giao hàng.' });
  }
  if (!contactIsValid) {
    return res.status(400).json({ error: 'Thông tin liên hệ phải là số điện thoại hoặc email hợp lệ.' });
  }
  if (!validConditions.includes(cleanCondition)) {
    return res.status(400).json({ error: 'Vui lòng chọn tình trạng sản phẩm.' });
  }

  const incomingMedia = Array.isArray(media) ? media : [];
  if (incomingMedia.length < 1 || incomingMedia.length > 30) {
    return res.status(400).json({ error: 'Tin đăng cần từ 1 đến 30 tệp ảnh/video.' });
  }
  const cleanMedia = [];
  for (const item of incomingMedia) {
    const url = String(item?.url || '');
    const type = String(item?.type || '');
    if (!url.startsWith('/uploads/') || url.includes('..') || !['image', 'video'].includes(type)) {
      return res.status(400).json({ error: 'Tệp đính kèm không hợp lệ. Vui lòng tải lại ảnh/video.' });
    }
    cleanMedia.push({
      url,
      type,
      name: String(item.name || '').slice(0, 120),
      size: Math.max(0, Number(item.size) || 0)
    });
  }
  if (!cleanMedia.some((item) => item.type === 'image')) {
    return res.status(400).json({ error: 'Vui lòng tải lên ít nhất một ảnh sản phẩm.' });
  }

  try {
    const product = await createProduct({
      category,
      categoryPath: String(categoryPath || '').slice(0, 200),
      title: cleanTitle,
      price: Math.round(numericPrice),
      description: cleanDescription,
      condition: cleanCondition,
      shippingAddress: cleanShipping,
      contact: cleanContact,
      media: cleanMedia,
      sellerId: String(seller.id).slice(0, 100),
      sellerName: String(seller.name).trim().slice(0, 60)
    });
    io.emit('product:new', product);
    res.status(201).json(product);
  } catch (error) {
    console.error('Lỗi đăng sản phẩm:', error);
    res.status(500).json({ error: 'Không thể đăng sản phẩm. Vui lòng thử lại.' });
  }
});

app.get('/api/conversations/:id/messages', async (req, res) => {
  const conversation = conversations.find((item) => item.id === req.params.id);
  if (!conversation) return res.status(404).json({ error: 'Không tìm thấy cuộc hội thoại.' });

  try {
    res.json(await getMessages(conversation.id));
  } catch (error) {
    console.error('Lỗi lấy lịch sử chat:', error);
    res.status(500).json({ error: 'Không thể tải lịch sử tin nhắn.' });
  }
});

const roomName = (conversationId) => `conversation:${conversationId}`;
const activeUsers = new Map();

function addActiveUser(conversationId, socketId, user) {
  if (!activeUsers.has(conversationId)) activeUsers.set(conversationId, new Map());
  activeUsers.get(conversationId).set(socketId, user);
}

function removeActiveUser(conversationId, socketId) {
  const users = activeUsers.get(conversationId);
  if (!users) return;
  users.delete(socketId);
  if (users.size === 0) activeUsers.delete(conversationId);
  io.to(roomName(conversationId)).emit('presence:update', {
    users: [...(activeUsers.get(conversationId)?.values() || [])]
  });
}

io.on('connection', (socket) => {
  socket.on('conversation:join', ({ conversationId, user } = {}, acknowledge = () => {}) => {
    const exists = conversations.some((item) => item.id === conversationId);
    if (!exists || !user || !['customer', 'seller'].includes(user.role) || !String(user.name || '').trim()) {
      acknowledge({ ok: false, error: 'Thông tin tham gia hội thoại không hợp lệ.' });
      return;
    }

    if (socket.data.conversationId) {
      socket.leave(roomName(socket.data.conversationId));
      removeActiveUser(socket.data.conversationId, socket.id);
    }

    const safeUser = {
      id: String(user.id || socket.id).slice(0, 80),
      name: String(user.name).trim().slice(0, 60),
      role: user.role
    };

    socket.data.conversationId = conversationId;
    socket.data.user = safeUser;
    socket.join(roomName(conversationId));
    addActiveUser(conversationId, socket.id, safeUser);

    const users = [...activeUsers.get(conversationId).values()];
    io.to(roomName(conversationId)).emit('presence:update', { users });
    acknowledge({ ok: true, users });
  });

  socket.on('conversation:leave', () => {
    const conversationId = socket.data.conversationId;
    if (!conversationId) return;
    socket.leave(roomName(conversationId));
    removeActiveUser(conversationId, socket.id);
    socket.data.conversationId = null;
  });

  socket.on('message:send', async ({ text } = {}, acknowledge = () => {}) => {
    const conversationId = socket.data.conversationId;
    const user = socket.data.user;
    const messageText = String(text || '').trim();

    if (!conversationId || !user) {
      acknowledge({ ok: false, error: 'Bạn chưa tham gia cuộc hội thoại.' });
      return;
    }
    if (!messageText) {
      acknowledge({ ok: false, error: 'Tin nhắn không được để trống.' });
      return;
    }
    if (messageText.length > 4000) {
      acknowledge({ ok: false, error: 'Tin nhắn tối đa 4.000 ký tự.' });
      return;
    }

    const message = {
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      conversationId,
      text: messageText,
      createdAt: new Date().toISOString(),
      user
    };

    try {
      await appendMessage(conversationId, message);
      io.to(roomName(conversationId)).emit('message:new', message);
      acknowledge({ ok: true, message });
    } catch (error) {
      console.error('Lỗi lưu tin nhắn:', error);
      acknowledge({ ok: false, error: 'Không thể lưu tin nhắn. Vui lòng thử lại.' });
    }
  });

  socket.on('typing:update', ({ isTyping } = {}) => {
    const conversationId = socket.data.conversationId;
    const user = socket.data.user;
    if (!conversationId || !user) return;
    socket.to(roomName(conversationId)).emit('typing:update', {
      user,
      isTyping: Boolean(isTyping)
    });
  });

  socket.on('disconnect', () => {
    const conversationId = socket.data.conversationId;
    if (conversationId) removeActiveUser(conversationId, socket.id);
  });
});

const here = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(here, '../dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

await initializeStore();
await initializeProducts();
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Chat server đang chạy tại http://localhost:${PORT}`);
});