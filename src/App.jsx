import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import StorefrontPage from './StorefrontPage.jsx';
import {
  Archive, ArrowLeft, Check, CheckCheck, ChevronDown, CircleHelp,
  ImagePlus, Info, Menu, MessageCircle, MoreHorizontal, Paperclip,
  Plus, Search, Send, Settings2, Smile, Store, UserRound, Users,
  X, Zap
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '';
const FILTERS = ['Tất cả', 'Đang trao đổi', 'Chờ xác nhận'];
const QUICK_REPLIES = ['Shop còn hàng không ạ?', 'Cho mình xin thêm ảnh nhé', 'Khi nào đơn được giao?'];

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function mergeMessages(previous, incoming) {
  const map = new Map();
  [...previous, ...incoming].forEach((message) => map.set(message.id, message));
  return [...map.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
}

function getOtherParty(conversation, role) {
  return role === 'seller' ? conversation.customer : conversation.seller;
}

function Avatar({ name, role, small = false }) {
  const initials = (name || '?').trim().split(/\s+/).slice(-2).map((part) => part[0]).join('').toUpperCase();
  return (
    <span className={`avatar ${small ? 'avatar-small' : ''} ${role === 'seller' ? 'avatar-seller' : 'avatar-customer'}`}>
      {initials || (role === 'seller' ? 'S' : 'K')}
      <i className="online-dot" />
    </span>
  );
}

function LoginScreen({ onLogin }) {
  const [role, setRole] = useState('customer');
  const [name, setName] = useState('Khách hàng Demo');

  const submit = (event) => {
    event.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    onLogin({
      id: `${role}-${cleanName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 7)}`,
      name: cleanName,
      role
    });
  };

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <div className="brand-mark"><MessageCircle size={24} /></div>
        <p className="eyebrow">DNU COMMERCE · LIVE SUPPORT</p>
        <h1>Bắt đầu trò chuyện</h1>
        <p className="login-copy">Chọn vai trò để tham gia khu vực nhắn tin demo giữa khách hàng và người bán.</p>
        <label className="field-label">Bạn tham gia với vai trò</label>
        <div className="role-switch">
          <button type="button" className={role === 'customer' ? 'role-option active' : 'role-option'} onClick={() => { setRole('customer'); setName('Khách hàng Demo'); }}>
            <UserRound size={19} />
            <span><b>Khách hàng</b><small>Hỏi sản phẩm, đơn hàng</small></span>
          </button>
          <button type="button" className={role === 'seller' ? 'role-option active' : 'role-option'} onClick={() => { setRole('seller'); setName('Shop Demo'); }}>
            <Store size={19} />
            <span><b>Người bán</b><small>Tư vấn và hỗ trợ mua hàng</small></span>
          </button>
        </div>
        <label className="field-label" htmlFor="display-name">Tên hiển thị</label>
        <input id="display-name" className="text-field" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} placeholder="Nhập tên của bạn" required />
        <button className="primary-button login-submit" type="submit">Vào hộp thư <ArrowLeft size={17} className="arrow-right" /></button>
        <p className="login-footnote">Bản demo dùng tên hiển thị, chưa có đăng ký tài khoản bảo mật.</p>
      </form>
    </main>
  );
}

function EmptyConversation() {
  return (
    <div className="empty-state">
      <div className="empty-icon"><MessageCircle size={30} /></div>
      <h2>Chọn một cuộc trò chuyện</h2>
      <p>Tất cả tin nhắn với khách hàng và người bán sẽ xuất hiện tại đây.</p>
    </div>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('dnu-chat-user') || 'null'); }
    catch { return null; }
  });
  const [conversations, setConversations] = useState([]);
  const [activeView, setActiveView] = useState('chat');
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [messages, setMessages] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Tất cả');
  const [draft, setDraft] = useState('');
  const [connected, setConnected] = useState(false);
  const [joinedConversationId, setJoinedConversationId] = useState('');
  const [socketReady, setSocketReady] = useState(0);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [bannerVisible, setBannerVisible] = useState(true);
  const [typingUser, setTypingUser] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showInfo, setShowInfo] = useState(false);
  const socketRef = useRef(null);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const scrollRef = useRef(null);
  const typingTimer = useRef(null);
  const selectedConversation = conversations.find((item) => item.id === selectedId);

  const loadConversations = useCallback(async () => {
    try {
      const response = await fetch(`${API}/api/conversations`);
      if (!response.ok) throw new Error('Không tải được danh sách hội thoại.');
      const data = await response.json();
      setConversations(data);
      setSelectedId((current) => current || data[0]?.id || '');
    } catch (error) {
      setNotice(`${error.message} Hãy kiểm tra máy chủ.`);
    }
  }, []);

  useEffect(() => { loadConversations(); }, [loadConversations]);

  useEffect(() => {
    if (!currentUser) return undefined;
    let cancelled = false;
    setProductsLoading(true);
    fetch(`${API}/api/products`)
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được danh sách sản phẩm.');
        return response.json();
      })
      .then((items) => { if (!cancelled) setProducts(Array.isArray(items) ? items : []); })
      .catch((error) => { if (!cancelled) setNotice(error.message); })
      .finally(() => { if (!cancelled) setProductsLoading(false); });
    return () => { cancelled = true; };
  }, [currentUser]);

  const createProduct = async (payload) => {
    if (currentUser?.role !== 'seller') return { ok: false, error: 'Chỉ người bán mới được đăng sản phẩm.' };
    try {
      const { files = [], ...productPayload } = payload;
      let media = [];
      if (files.length) {
        const formData = new FormData();
        files.forEach((file) => formData.append('files', file));
        const uploadResponse = await fetch(`${API}/api/uploads`, {
          method: 'POST',
          headers: { 'x-user-role': currentUser.role },
          body: formData
        });
        const uploadResult = await uploadResponse.json();
        if (!uploadResponse.ok) return { ok: false, error: uploadResult.error || 'Tải ảnh/video lên thất bại.' };
        media = uploadResult.files || [];
      }

      const response = await fetch(`${API}/api/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...productPayload, media, seller: currentUser })
      });
      const result = await response.json();
      if (!response.ok) return { ok: false, error: result.error || 'Không thể đăng sản phẩm.' };
      setProducts((previous) => [result, ...previous.filter((item) => item.id !== result.id)]);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Không kết nối được máy chủ. Vui lòng thử lại.' };
    }
  };
  const handleLogin = (user) => {
    sessionStorage.setItem('dnu-chat-user', JSON.stringify(user));
    setCurrentUser(user);
  };

  const logout = () => {
    socketRef.current?.disconnect();
    sessionStorage.removeItem('dnu-chat-user');
    setCurrentUser(null);
    setConnected(false);
    setMessages([]);
  };

  useEffect(() => {
    if (!currentUser) return undefined;
    const socket = io(API || window.location.origin, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      setSocketReady((value) => value + 1);
      setNotice('');
    });
    socket.on('disconnect', () => {
      setConnected(false);
      setOnlineUsers([]);
    });
    socket.on('connect_error', () => {
      setConnected(false);
      setNotice('Không thể kết nối máy chủ chat. Đang thử kết nối lại…');
    });
    socket.on('product:new', (product) => {
      setProducts((previous) => [product, ...previous.filter((item) => item.id !== product.id)]);
    });
    socket.on('message:new', (message) => {
      if (message.conversationId === selectedIdRef.current) {
        setMessages((previous) => mergeMessages(previous, [message]));
      }
    });
    socket.on('typing:update', ({ user, isTyping }) => {
      if (user?.id === currentUser.id) return;
      setTypingUser(isTyping ? user : null);
    });
    socket.on('presence:update', ({ users }) => setOnlineUsers(users || []));

    return () => {
      clearTimeout(typingTimer.current);
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !selectedId || !connected || !socketRef.current) return;
    setOnlineUsers([]);
    socketRef.current.emit('conversation:join', {
      conversationId: selectedId,
      user: currentUser
    }, (result) => {
      if (!result?.ok) setNotice(result?.error || 'Không thể tham gia cuộc hội thoại.');
      else { setOnlineUsers(result.users || []); setJoinedConversationId(selectedId); }
    });
    return () => {
      socketRef.current?.emit('conversation:leave');
    };
  }, [currentUser, selectedId, connected, socketReady]);

  useEffect(() => {
    if (!currentUser || !selectedId) return undefined;
    let cancelled = false;
    setMessages([]);
    setLoadingMessages(true);
    setTypingUser(null);

    fetch(`${API}/api/conversations/${encodeURIComponent(selectedId)}/messages`)
      .then((response) => {
        if (!response.ok) throw new Error('Không tải được lịch sử tin nhắn.');
        return response.json();
      })
      .then((history) => {
        if (!cancelled) setMessages((previous) => mergeMessages(previous, history));
      })
      .catch((error) => { if (!cancelled) setNotice(error.message); })
      .finally(() => { if (!cancelled) setLoadingMessages(false); });

    return () => { cancelled = true; };
  }, [currentUser, selectedId]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, typingUser]);

  const filteredConversations = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return conversations.filter((conversation) => {
      const other = getOtherParty(conversation, currentUser?.role);
      const matchesQuery = !query || [
        other?.name, conversation.orderCode, conversation.product
      ].some((value) => String(value || '').toLocaleLowerCase('vi').includes(query));
      const matchesFilter = filter === 'Tất cả' || conversation.status === filter;
      return matchesQuery && matchesFilter;
    });
  }, [conversations, search, currentUser, filter]);

  const selectConversation = (id) => {
    setSelectedId(id);
    setMobileChatOpen(true);
  };

  const sendMessage = (event) => {
    event?.preventDefault();
    const text = draft.trim();
    const socket = socketRef.current;
    if (!text || !socket || !connected || joinedConversationId !== selectedId || sending) return;
    setSending(true);
    socket.emit('message:send', { text }, (result) => {
      setSending(false);
      if (result?.ok) {
        setDraft('');
        socket.emit('typing:update', { isTyping: false });
        setNotice('');
      } else {
        setNotice(result?.error || 'Gửi tin nhắn thất bại.');
      }
    });
  };

  const updateDraft = (value) => {
    setDraft(value);
    const socket = socketRef.current;
    if (!socket || !connected) return;
    socket.emit('typing:update', { isTyping: Boolean(value.trim()) });
    clearTimeout(typingTimer.current);
    if (value.trim()) {
      typingTimer.current = setTimeout(() => socket.emit('typing:update', { isTyping: false }), 1400);
    }
  };

  const isOtherOnline = onlineUsers.some((user) => user.role !== currentUser?.role);
  const otherParty = selectedConversation ? getOtherParty(selectedConversation, currentUser?.role) : null;

  if (!currentUser) return <LoginScreen onLogin={handleLogin} />;

  return (
    <div className="app-shell">
      <nav className="icon-rail" aria-label="Điều hướng">
        <button className="rail-logo" aria-label="DNU Chat"><MessageCircle size={21} /></button>
        <button className={`rail-button ${activeView === 'chat' ? 'rail-active' : ''}`} aria-label="Tin nhắn" onClick={() => setActiveView('chat')}><MessageCircle size={21} /></button>
        <button className="rail-button" aria-label="Khách hàng"><Users size={21} /></button>
        <button className={`rail-button ${activeView === 'store' ? 'rail-active' : ''}`} aria-label="Cửa hàng" onClick={() => setActiveView('store')}><Store size={21} /></button>
        <div className="rail-bottom">
          <button className="rail-button" aria-label="Trợ giúp" onClick={() => setShowInfo(!showInfo)}><CircleHelp size={20} /></button>
          <button className="profile-button" title={currentUser.name} onClick={logout}>{currentUser.name.slice(0, 1).toUpperCase()}</button>
        </div>
      </nav>

      {activeView === 'chat' && sidebarOpen && <aside className={`chat-sidebar ${mobileChatOpen ? 'mobile-hidden' : ''}`}>
        <header className="sidebar-header">
          <div>
            <span className="brand-name">DNU Chat</span>
            <span className="role-chip">{currentUser.role === 'seller' ? 'Người bán' : 'Khách hàng'}</span>
          </div>
          <div className="header-actions">
            <button className="icon-button" aria-label="Tạo hội thoại" onClick={() => setNotice('Demo đang sử dụng các hội thoại mẫu.')}><Plus size={20} /></button>
            <button className="icon-button" aria-label="Tùy chọn" onClick={() => setShowInfo(!showInfo)}><MoreHorizontal size={20} /></button>
          </div>
        </header>

        <div className="sidebar-tools">
          <label className="search-box">
            <Search size={17} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm khách hàng, đơn hàng..." />
            {search && <button type="button" onClick={() => setSearch('')} aria-label="Xóa tìm kiếm"><X size={15} /></button>}
          </label>
          <div className="filter-row">
            {FILTERS.map((item) => <button key={item} className={filter === item ? 'filter-pill selected' : 'filter-pill'} onClick={() => setFilter(item)}>{item}</button>)}
          </div>
        </div>

        <div className="conversation-list">
          <button className="archive-row" onClick={() => setNotice('Không có hội thoại nào được lưu trữ.')}>
            <Archive size={19} /><span>Đã lưu trữ</span><ChevronDown size={15} className="archive-chevron" />
          </button>
          <div className="list-caption">HỘI THOẠI GẦN ĐÂY <span>{filteredConversations.length}</span></div>
          {filteredConversations.map((conversation) => {
            const other = getOtherParty(conversation, currentUser.role);
            const latest = conversation.id === selectedId ? messages.at(-1) : null;
            return (
              <button key={conversation.id} className={`conversation-item ${selectedId === conversation.id ? 'conversation-selected' : ''}`} onClick={() => selectConversation(conversation.id)}>
                <Avatar name={other?.name} role={currentUser.role === 'seller' ? 'customer' : 'seller'} />
                <span className="conversation-meta">
                  <span className="conversation-top"><b>{other?.name || 'Người dùng'}</b><time>{formatTime(latest?.createdAt)}</time></span>
                  <span className="conversation-product">{conversation.orderCode} · {conversation.product}</span>
                  <span className="conversation-preview">{latest?.text || 'Mở cuộc trò chuyện để xem tin nhắn'}</span>
                </span>
                <span className="conversation-indicator" />
              </button>
            );
          })}
          {filteredConversations.length === 0 && <div className="list-empty">Không tìm thấy cuộc hội thoại.</div>}
        </div>

        <footer className="sidebar-footer">
          <div className="user-summary">
            <Avatar name={currentUser.name} role={currentUser.role} small />
            <span><b>{currentUser.name}</b><small>{currentUser.role === 'seller' ? 'Tài khoản người bán' : 'Tài khoản khách hàng'}</small></span>
          </div>
          <button className="icon-button" title="Đăng xuất / đổi vai trò" onClick={logout}><Settings2 size={19} /></button>
        </footer>
      </aside>}

      {activeView === 'chat' && <main className={`conversation-panel ${mobileChatOpen ? 'mobile-open' : ''}`}>
        {selectedConversation ? <>
          <header className="conversation-header">
            <button className="icon-button mobile-back" onClick={() => setMobileChatOpen(false)} aria-label="Quay lại"><ArrowLeft size={20} /></button>
            <Avatar name={otherParty?.name} role={currentUser.role === 'seller' ? 'customer' : 'seller'} small />
            <div className="header-person">
              <h1>{otherParty?.name || 'Cuộc trò chuyện'}</h1>
              <p><span className={connected && isOtherOnline ? 'presence-dot online' : 'presence-dot'} />{connected ? (isOtherOnline ? 'Đang hoạt động' : 'Đã kết nối máy chủ') : 'Đang kết nối...'}</p>
            </div>
            <div className="header-right">
              <span className="order-tag">{selectedConversation.orderCode}</span>
              <button className="icon-button" aria-label="Thông tin hội thoại" onClick={() => setShowInfo(!showInfo)}><Info size={19} /></button>
              <button className="icon-button" aria-label="Thêm tùy chọn" onClick={() => setNotice('Các tùy chọn nâng cao sẽ được cấu hình theo hệ thống bán hàng.')}><MoreHorizontal size={20} /></button>
            </div>
          </header>

          {bannerVisible && <div className="notice-banner">
            <Zap size={18} />
            <p><b>Trao đổi trực tiếp</b><span> · Tin nhắn được đồng bộ qua máy chủ và lưu lại để xem sau.</span></p>
            <button onClick={() => setBannerVisible(false)} aria-label="Đóng thông báo"><X size={17} /></button>
          </div>}

          <section className="message-canvas" ref={scrollRef} aria-label="Nội dung trò chuyện">
            <div className="date-divider"><span>HỘI THOẠI · {selectedConversation.orderCode}</span></div>
            <div className="product-context">
              <div className="product-thumb"><Store size={21} /></div>
              <div><small>SẢN PHẨM / ĐƠN HÀNG</small><b>{selectedConversation.product}</b><span>{selectedConversation.status}</span></div>
            </div>

            {loadingMessages && <div className="loading-history">Đang tải lịch sử tin nhắn...</div>}
            {!loadingMessages && messages.length === 0 && <div className="message-empty"><MessageCircle size={24} /><b>Bắt đầu cuộc trò chuyện</b><span>Gửi tin nhắn đầu tiên cho {otherParty?.name || 'đối phương'}.</span></div>}
            {messages.map((message, index) => {
              const mine = message.user?.id === currentUser.id;
              const showAuthor = !mine && (index === 0 || messages[index - 1]?.user?.id !== message.user?.id);
              return (
                <div key={message.id} className={`message-row ${mine ? 'message-mine' : 'message-theirs'}`}>
                  {!mine && <div className="message-avatar-slot">{showAuthor && <Avatar name={message.user?.name} role={message.user?.role} small />}</div>}
                  <div className="message-stack">
                    {showAuthor && <span className="message-author">{message.user?.name || 'Người tham gia'} · {message.user?.role === 'seller' ? 'Người bán' : 'Khách hàng'}</span>}
                    <div className="message-bubble">{message.text}</div>
                    <div className="message-meta"><time>{formatTime(message.createdAt)}</time>{mine && <CheckCheck size={14} />}</div>
                  </div>
                </div>
              );
            })}
            {typingUser && <div className="typing-indicator"><span /><span /><span /> {typingUser.name} đang nhập...</div>}
          </section>

          <footer className="composer-area">
            <div className="quick-replies">
              {QUICK_REPLIES.map((reply) => <button key={reply} onClick={() => updateDraft(reply)}>{reply}</button>)}
            </div>
            <form className="message-composer" onSubmit={sendMessage}>
              <button type="button" className="composer-icon" aria-label="Đính kèm" onClick={() => setNotice('Tính năng đính kèm tệp chưa được bật trong bản demo.')}><Paperclip size={19} /></button>
              <input
                value={draft}
                onChange={(event) => updateDraft(event.target.value)}
                placeholder="Nhập tin nhắn..."
                aria-label="Nhập tin nhắn"
                maxLength={4000}
                disabled={!connected}
              />
              <span className="composer-counter">{draft.length > 0 ? `${draft.length}/4000` : ''}</span>
              <button type="button" className="composer-icon optional-icon" aria-label="Emoji" onClick={() => updateDraft(draft + ' 😊')}><Smile size={19} /></button>
              <button type="submit" className="send-button" disabled={!draft.trim() || !connected || joinedConversationId !== selectedId || sending} aria-label="Gửi tin nhắn">
                <Send size={18} />
              </button>
            </form>
            <div className="composer-hint"><span>{connected ? 'Đã kết nối máy chủ' : 'Đang chờ kết nối máy chủ'}</span><span>Enter để gửi tin nhắn</span></div>
          </footer>
        </> : <EmptyConversation />}
      </main>}
      {activeView === 'store' && <StorefrontPage
        currentUser={currentUser}
        products={products}
        loading={productsLoading}
        onCreate={createProduct}
        onNotice={setNotice}
        connected={connected}
      />}

      {showInfo && <div className="info-popover">
        <div className="info-popover-head"><b>Thông tin phiên chat</b><button onClick={() => setShowInfo(false)}><X size={16} /></button></div>
        <p><span>Đăng nhập</span><b>{currentUser.name}</b></p>
        <p><span>Vai trò</span><b>{currentUser.role === 'seller' ? 'Người bán' : 'Khách hàng'}</b></p>
        <p><span>Kết nối</span><b className={connected ? 'text-online' : 'text-offline'}>{connected ? 'Đang hoạt động' : 'Ngoại tuyến'}</b></p>
        <button className="switch-account" onClick={logout}>Đổi tài khoản / vai trò</button>
      </div>}

      {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Đóng"><X size={16} /></button></div>}
    </div>
  );
}