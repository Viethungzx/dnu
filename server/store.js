import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(here, 'data');
const dataFile = path.join(dataDir, 'messages.json');

const sampleTime = (minutesAgo) => new Date(Date.now() - minutesAgo * 60_000).toISOString();

const seed = {
  'order-1001': [
    {
      id: 'seed-1001-1',
      conversationId: 'order-1001',
      text: 'Xin chào, shop cho mình hỏi đơn hàng này còn hàng không ạ?',
      createdAt: sampleTime(58),
      user: { id: 'customer-minhanh', name: 'Minh Anh', role: 'customer' }
    },
    {
      id: 'seed-1001-2',
      conversationId: 'order-1001',
      text: 'Dạ còn hàng bạn nhé. Shop có thể gửi đi trong hôm nay.',
      createdAt: sampleTime(54),
      user: { id: 'seller-tiem-moc', name: 'Tiệm Mộc', role: 'seller' }
    },
    {
      id: 'seed-1001-3',
      conversationId: 'order-1001',
      text: 'Tuyệt quá. Mình muốn xác nhận màu gỗ sồi nhé.',
      createdAt: sampleTime(49),
      user: { id: 'customer-minhanh', name: 'Minh Anh', role: 'customer' }
    }
  ],
  'order-1002': [
    {
      id: 'seed-1002-1',
      conversationId: 'order-1002',
      text: 'Shop ơi, sản phẩm có được đổi size không?',
      createdAt: sampleTime(160),
      user: { id: 'customer-hoangnam', name: 'Hoàng Nam', role: 'customer' }
    },
    {
      id: 'seed-1002-2',
      conversationId: 'order-1002',
      text: 'Có ạ. Bạn giữ nguyên tem và nhắn shop trong vòng 7 ngày nhé.',
      createdAt: sampleTime(145),
      user: { id: 'seller-nhacuamay', name: 'Nhà Của Mây', role: 'seller' }
    }
  ],
  'order-1003': [
    {
      id: 'seed-1003-1',
      conversationId: 'order-1003',
      text: 'Mình muốn đặt trước combo cuối tuần.',
      createdAt: sampleTime(1_440),
      user: { id: 'customer-lanphuong', name: 'Lan Phương', role: 'customer' }
    }
  ]
};

let writeQueue = Promise.resolve();

export async function initializeStore() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(dataFile);
  } catch {
    await fs.writeFile(dataFile, JSON.stringify(seed, null, 2), 'utf8');
  }
}

export async function readMessages() {
  await initializeStore();
  try {
    const raw = await fs.readFile(dataFile, 'utf8');
    return JSON.parse(raw);
  } catch (error) {
    console.error('Không thể đọc dữ liệu chat:', error);
    return structuredClone(seed);
  }
}

export async function getMessages(conversationId) {
  const all = await readMessages();
  return Array.isArray(all[conversationId]) ? all[conversationId] : [];
}

export async function appendMessage(conversationId, message) {
  writeQueue = writeQueue.then(async () => {
    const all = await readMessages();
    if (!Array.isArray(all[conversationId])) all[conversationId] = [];
    all[conversationId].push(message);
    const temporaryFile = dataFile + '.tmp';
    await fs.writeFile(temporaryFile, JSON.stringify(all, null, 2), 'utf8');
    await fs.rename(temporaryFile, dataFile);
  });
  await writeQueue;
  return message;
}