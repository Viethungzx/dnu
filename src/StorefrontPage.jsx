import { useMemo, useState } from 'react';
import {
  ArrowLeft, BookOpen, CarFront, CheckCircle2, ChevronDown,
  ImagePlus, Laptop, Plus, Search, ShoppingBag, Store, X
} from 'lucide-react';

const CATEGORIES = [
  { id: 'vehicles', name: 'Xe', detail: 'Ô tô, xe máy và phương tiện', Icon: CarFront },
  { id: 'books', name: 'Sách', detail: 'Sách học tập và đọc thêm', Icon: BookOpen },
  { id: 'electronics', name: 'Đồ điện tử', detail: 'Điện thoại, máy tính và thiết bị', Icon: Laptop }
];

const formatPrice = (value) => new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0
}).format(Number(value) || 0);

function ProductCard({ product, currentUser }) {
  const category = CATEGORIES.find((item) => item.id === product.category);
  const Icon = category?.Icon || ShoppingBag;
  const isMine = product.sellerId === currentUser.id;

  return (
    <article className="market-product-card">
      <div className="market-product-visual">
        {product.imageUrl
          ? <img src={product.imageUrl} alt={product.title} loading="lazy" />
          : <div className="market-product-placeholder"><Icon size={42} strokeWidth={1.25} /><span>Chưa có ảnh sản phẩm</span></div>}
        <span className="market-product-category">{category?.name || 'Sản phẩm'}</span>
        {isMine && <span className="market-own-tag">Tin của bạn</span>}
      </div>
      <div className="market-product-info">
        <div className="market-product-seller"><span className="market-seller-dot" />{product.sellerName}</div>
        <h3>{product.title}</h3>
        <div className="market-product-price">{formatPrice(product.price)}</div>
        {product.description && <p>{product.description}</p>}
        <div className="market-product-date">{new Date(product.createdAt).toLocaleDateString('vi-VN')}</div>
      </div>
    </article>
  );
}

function ListingDialog({ onClose, onCreate, busy }) {
  const [category, setCategory] = useState('vehicles');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    const result = await onCreate({
      category, title: title.trim(), price: Number(price),
      description: description.trim(), imageUrl: imageUrl.trim()
    });
    if (!result?.ok) setError(result?.error || 'Không thể đăng sản phẩm.');
  };

  return (
    <div className="market-modal-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onClose();
    }}>
      <form className="market-listing-dialog" onSubmit={submit}>
        <div className="market-dialog-head">
          <div><span className="market-dialog-kicker">DNU MARKETPLACE</span><h2>Đăng sản phẩm</h2></div>
          <button type="button" className="market-close-button" onClick={onClose} disabled={busy} aria-label="Đóng"><X size={19} /></button>
        </div>

        <label className="market-field-label" htmlFor="listing-category">Danh mục</label>
        <select id="listing-category" className="market-input" value={category} onChange={(event) => setCategory(event.target.value)}>
          {CATEGORIES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>

        <label className="market-field-label" htmlFor="listing-title">Tên sản phẩm</label>
        <input id="listing-title" className="market-input" value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={100} placeholder="Ví dụ: Xe máy Honda Vision 2022" required />

        <label className="market-field-label" htmlFor="listing-price">Giá bán (VNĐ)</label>
        <input id="listing-price" className="market-input" type="number" min="0" max="1000000000000" step="1000" value={price} onChange={(event) => setPrice(event.target.value)} placeholder="Nhập giá bán" required />

        <label className="market-field-label" htmlFor="listing-description">Mô tả</label>
        <textarea id="listing-description" className="market-input market-textarea" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1500} placeholder="Tình trạng, thông tin và chi tiết sản phẩm..." />

        <label className="market-field-label" htmlFor="listing-image">Link ảnh sản phẩm <span>(không bắt buộc)</span></label>
        <input id="listing-image" className="market-input" type="url" value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} placeholder="https://..." />

        {error && <div className="market-form-error">{error}</div>}
        <div className="market-dialog-actions">
          <button type="button" className="market-secondary-button" onClick={onClose} disabled={busy}>Hủy</button>
          <button type="submit" className="market-primary-button" disabled={busy}>{busy ? 'Đang đăng...' : <><Plus size={17} /> Đăng sản phẩm</>}</button>
        </div>
      </form>
    </div>
  );
}

export default function StorefrontPage({ currentUser, products, loading, onCreate, onNotice, connected }) {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const counts = useMemo(() => CATEGORIES.reduce((acc, item) => {
    acc[item.id] = products.filter((product) => product.category === item.id).length;
    return acc;
  }, {}), [products]);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('vi');
    return products.filter((product) => {
      const categoryMatch = category === 'all' || product.category === category;
      const searchMatch = !query || [product.title, product.description, product.sellerName]
        .some((value) => String(value || '').toLocaleLowerCase('vi').includes(query));
      return categoryMatch && searchMatch;
    });
  }, [products, category, search]);

  const selectedCategory = CATEGORIES.find((item) => item.id === category);
  const emptyTitle = search
    ? 'Không tìm thấy sản phẩm phù hợp'
    : category === 'all'
      ? 'Chưa có sản phẩm được đăng bán'
      : `Chưa có ${selectedCategory?.name.toLocaleLowerCase('vi')} được đăng bán`;

  const submitListing = async (payload) => {
    setBusy(true);
    const result = await onCreate(payload);
    setBusy(false);
    if (result?.ok) setDialogOpen(false);
    return result;
  };

  return (
    <main className="storefront-view">
      <header className="market-header">
        <div className="market-brand-lockup">
          <span className="market-brand-icon"><Store size={22} /></span>
          <div><span className="market-eyebrow">DNU MARKETPLACE</span><h1>Chợ của bạn<span>.</span></h1></div>
        </div>
        <div className="market-header-actions">
          <span className={connected ? 'market-server-status is-live' : 'market-server-status'}><i />{connected ? 'Đang kết nối' : 'Đang ngoại tuyến'}</span>
          {currentUser.role === 'seller' && <button className="market-primary-button market-add-button" onClick={() => setDialogOpen(true)}><Plus size={17} /> Đăng sản phẩm</button>}
          <span className="market-user-chip">{currentUser.name}</span>
        </div>
      </header>

      <section className="market-welcome">
        <div>
          <p className="market-eyebrow">MUA BÁN TRỰC TIẾP</p>
          <h2>Tìm món đồ <span>đúng với bạn.</span></h2>
          <p className="market-welcome-copy">Sản phẩm chỉ xuất hiện khi người bán đăng tin. Không có hàng mẫu hoặc sản phẩm tự tạo.</p>
        </div>
        <div className="market-bag-art"><ShoppingBag size={48} strokeWidth={1.1} /></div>
      </section>

      <section className="market-categories-section">
        <div className="market-section-heading"><div><span className="market-eyebrow">DANH MỤC</span><h2>Khám phá sản phẩm</h2></div><span className="market-total-count">{products.length} tin đăng</span></div>
        <div className="market-category-grid">
          <button className={category === 'all' ? 'market-category-card active' : 'market-category-card'} onClick={() => setCategory('all')}>
            <span className="market-category-icon all-icon"><ShoppingBag size={22} /></span>
            <span><b>Tất cả</b><small>{products.length} sản phẩm</small></span>
            <ChevronDown size={16} className="market-category-arrow" />
          </button>
          {CATEGORIES.map(({ id, name, detail, Icon }) => (
            <button key={id} className={category === id ? 'market-category-card active' : 'market-category-card'} onClick={() => setCategory(id)}>
              <span className={`market-category-icon category-${id}`}><Icon size={22} /></span>
              <span><b>{name}</b><small>{counts[id] || 0} sản phẩm · {detail}</small></span>
              <ChevronDown size={16} className="market-category-arrow" />
            </button>
          ))}
        </div>
      </section>

      <section className="market-results-section">
        <div className="market-results-heading">
          <div><span className="market-eyebrow">GIAN HÀNG CỘNG ĐỒNG</span><h2>{selectedCategory?.name || 'Tất cả sản phẩm'} <span>{visibleProducts.length}</span></h2></div>
          <label className="market-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm sản phẩm, người bán..." />{search && <button onClick={() => setSearch('')} aria-label="Xóa tìm kiếm"><X size={15} /></button>}</label>
        </div>

        {loading ? <div className="market-empty-state"><div className="market-empty-icon"><ShoppingBag size={28} /></div><b>Đang tải sản phẩm...</b></div>
          : visibleProducts.length > 0
            ? <div className="market-product-grid">{visibleProducts.map((product) => <ProductCard key={product.id} product={product} currentUser={currentUser} />)}</div>
            : <div className="market-empty-state">
                <div className="market-empty-icon"><ShoppingBag size={29} /></div>
                <h3>{emptyTitle}</h3>
                <p>{search ? 'Thử từ khóa khác hoặc chọn danh mục khác.' : 'Khi người bán đăng sản phẩm vào danh mục này, sản phẩm sẽ hiển thị tại đây.'}</p>
                {currentUser.role === 'seller' && !search && <button className="market-primary-button" onClick={() => setDialogOpen(true)}><Plus size={17} /> Đăng sản phẩm đầu tiên</button>}
                {category !== 'all' && <button className="market-text-button" onClick={() => setCategory('all')}>Xem tất cả danh mục</button>}
              </div>}
      </section>

      <footer className="market-footer"><span>Chỉ hiển thị tin đăng thực tế từ người bán.</span><span>{currentUser.role === 'seller' ? 'Bạn đang ở chế độ người bán.' : 'Bạn đang ở chế độ khách hàng.'}</span></footer>

      {dialogOpen && <ListingDialog onClose={() => !busy && setDialogOpen(false)} onCreate={submitListing} busy={busy} />}
    </main>
  );
}
