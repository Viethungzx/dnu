import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen, BookMarked, Calculator, Laptop, LampDesk, Backpack, CarFront,
  Plus, Search, ShoppingBag, Store, X, Heart, ArrowUpRight, SlidersHorizontal,
  MapPin, Sparkles, ShieldCheck, PackageCheck, MessageCircle
} from 'lucide-react';
import SellerListingPage from './SellerListingPage.jsx';

const CATEGORIES = [
  { id: 'books', name: 'Sách & giáo trình', short: 'Sách', detail: 'Giáo trình, sách chuyên ngành', Icon: BookOpen },
  { id: 'study', name: 'Đồ dùng học tập', short: 'Học tập', detail: 'Máy tính, bút, vở, dụng cụ', Icon: Calculator },
  { id: 'electronics', name: 'Điện tử', short: 'Điện tử', detail: 'Laptop, điện thoại, phụ kiện', Icon: Laptop },
  { id: 'dorm', name: 'Đồ ký túc xá', short: 'Ký túc xá', detail: 'Đèn, quạt, đồ gia dụng', Icon: LampDesk },
  { id: 'personal', name: 'Đồ cá nhân', short: 'Cá nhân', detail: 'Balo, thời trang, vật dụng', Icon: Backpack },
  { id: 'vehicles', name: 'Phương tiện', short: 'Xe', detail: 'Xe đạp và phương tiện cá nhân', Icon: CarFront }
];

const formatPrice = (value) => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0
}).format(Number(value) || 0);

const normalize = (value) => String(value || '').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLocaleLowerCase('vi');

function ProductCard({ product, currentUser, onOpen, favorite, onFavorite }) {
  const category = CATEGORIES.find((item) => item.id === product.category);
  const Icon = category?.Icon || ShoppingBag;
  const isMine = product.sellerId === currentUser.id;
  const cover = product.media?.find((item) => item.type === 'image')?.url || product.imageUrl;
  const date = product.createdAt ? new Date(product.createdAt) : null;
  const dateLabel = date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) : '';

  return (
    <article className="market-product-card market-reveal">
      <button className="market-product-open" type="button" onClick={() => onOpen(product)} aria-label={'Xem ' + product.title}>
        <div className="market-product-visual">
          {cover ? <img src={cover} alt={product.title} loading="lazy" /> :
            <div className="market-product-placeholder"><Icon size={42} strokeWidth={1.25} /><span>Chưa có ảnh sản phẩm</span></div>}
          <span className="market-product-category">{category?.short || 'Khác'}</span>
          {isMine && <span className="market-own-tag">Tin của bạn</span>}
          <span className="market-image-open"><ArrowUpRight size={18}/></span>
        </div>
        <div className="market-product-info">
          <div className="market-product-seller"><span className="market-seller-dot" />{product.sellerName || 'Người bán'}</div>
          <h3>{product.title}</h3>
          <div className="market-product-price">{formatPrice(product.price)}</div>
          <div className="market-product-meta">
            <span>{product.condition || 'Đã qua sử dụng'}</span>
            {dateLabel && <span>{dateLabel}</span>}
          </div>
        </div>
      </button>
      <button className={favorite ? 'market-favorite is-favorite' : 'market-favorite'} type="button"
        onClick={() => onFavorite(product.id)} aria-label={favorite ? 'Bỏ yêu thích' : 'Thêm yêu thích'}>
        <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />
      </button>
    </article>
  );
}

function ProductDetail({ product, onClose, currentUser }) {
  const category = CATEGORIES.find((item) => item.id === product.category);
  const images = (product.media || []).filter((item) => item.type === 'image');
  const [activeImage, setActiveImage] = useState(0);
  const cover = images[activeImage]?.url || product.imageUrl;
  return (
    <div className="market-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="market-detail-modal" role="dialog" aria-modal="true" aria-label="Chi tiết sản phẩm">
        <button className="market-modal-close" type="button" onClick={onClose} aria-label="Đóng"><X size={20}/></button>
        <div className="market-detail-media">
          {cover ? <img src={cover} alt={product.title}/> : <div className="market-product-placeholder"><ShoppingBag size={42}/><span>Chưa có ảnh</span></div>}
          {images.length > 1 && <div className="market-detail-thumbs">{images.map((item, index) =>
            <button type="button" key={item.url} className={activeImage === index ? 'active' : ''} onClick={() => setActiveImage(index)}>
              <img src={item.url} alt={'Ảnh ' + (index + 1)}/>
            </button>)}</div>}
        </div>
        <div className="market-detail-copy">
          <span className="market-eyebrow">{category?.name || 'Sản phẩm đã qua sử dụng'}</span>
          <h2>{product.title}</h2>
          <div className="market-detail-price">{formatPrice(product.price)}</div>
          <div className="market-detail-tags"><span>{product.condition || 'Đã qua sử dụng'}</span><span><ShieldCheck size={14}/> Tin đăng cộng đồng</span></div>
          <p className="market-detail-description">{product.description || 'Người bán chưa thêm mô tả.'}</p>
          <div className="market-detail-seller"><span className="market-seller-avatar">{(product.sellerName || 'S').slice(0,1).toUpperCase()}</span><div><b>{product.sellerName || 'Người bán'}</b><small>Người đăng sản phẩm</small></div></div>
          {product.shippingAddress && <p className="market-detail-location"><MapPin size={15}/>{product.shippingAddress}</p>}
          {product.sellerId === currentUser.id
            ? <div className="market-detail-note"><PackageCheck size={17}/> Đây là tin đăng của bạn.</div>
            : <a className="market-primary-button market-contact-button" href={product.contact?.includes('@') ? 'mailto:' + product.contact : 'tel:' + (product.contact || '')}>
                <MessageCircle size={17}/> Liên hệ người bán
              </a>}
          <p className="market-detail-disclaimer">Hãy kiểm tra tình trạng sản phẩm và thống nhất cách giao nhận trước khi thanh toán.</p>
        </div>
      </section>
    </div>
  );
}

export default function StorefrontPage({ currentUser, products, loading, onCreate, connected }) {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [listingOpen, setListingOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('dnu-market-favorites') || '[]'); } catch { return []; }
  });

  useEffect(() => {
    const nodes = document.querySelectorAll('.market-reveal');
    if (!('IntersectionObserver' in window)) { nodes.forEach((node) => node.classList.add('is-visible')); return; }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: '0px 0px -36px 0px' });
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [products, category, search, loading]);

  useEffect(() => {
    const onKeyDown = (event) => { if (event.key === 'Escape') setSelectedProduct(null); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const counts = useMemo(() => CATEGORIES.reduce((acc, item) => {
    acc[item.id] = products.filter((product) => product.category === item.id).length;
    return acc;
  }, {}), [products]);

  const visibleProducts = useMemo(() => {
    const query = normalize(search.trim());
    const result = products.filter((product) => {
      const categoryMatch = category === 'all' || product.category === category;
      const haystack = normalize([product.title, product.description, product.sellerName, product.categoryPath, product.condition].join(' '));
      return categoryMatch && (!query || haystack.includes(query));
    });
    return result.sort((a, b) => {
      if (sort === 'price-low') return Number(a.price) - Number(b.price);
      if (sort === 'price-high') return Number(b.price) - Number(a.price);
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
  }, [products, category, search, sort]);

  const selectedCategory = CATEGORIES.find((item) => item.id === category);
  const emptyTitle = search ? 'Không tìm thấy món đồ phù hợp'
    : category === 'all' ? 'Chưa có món đồ nào được pass lại'
    : 'Chưa có tin đăng trong mục ' + (selectedCategory?.name || '').toLocaleLowerCase('vi');

  const toggleFavorite = (id) => setFavorites((previous) => {
    const next = previous.includes(id) ? previous.filter((item) => item !== id) : [...previous, id];
    try { localStorage.setItem('dnu-market-favorites', JSON.stringify(next)); } catch {}
    return next;
  });

  if (listingOpen) return <SellerListingPage currentUser={currentUser} onCreate={onCreate} onBack={() => setListingOpen(false)} />;

  return (
    <main className="storefront-view market-premium">
      <header className="market-header">
        <button className="market-brand-lockup" type="button" onClick={() => { setCategory('all'); setSearch(''); }}>
          <span className="market-brand-icon"><Store size={21}/></span>
          <span><span className="market-eyebrow">VIETHUNG · STUDENT MARKET</span><h1>Pass lại <span>thật dễ.</span></h1></span>
        </button>
        <div className="market-header-actions">
          <span className={connected ? 'market-server-status is-live' : 'market-server-status'}><i/>{connected ? 'Đang kết nối' : 'Ngoại tuyến'}</span>
          <span className="market-user-chip">{currentUser.name}</span>
          {currentUser.role === 'seller' && <button className="market-primary-button market-add-button" onClick={() => setListingOpen(true)}><Plus size={17}/> Đăng tin</button>}
        </div>
      </header>

      <section className="market-hero market-reveal">
        <div className="market-hero-copy">
          <span className="market-hero-kicker"><Sparkles size={14}/> CHỢ ĐỒ SINH VIÊN</span>
          <h2>Đồ còn tốt.<br/><span>Giá dễ thương.</span></h2>
          <p>Mua lại món cần dùng, pass đi món không còn cần. Sách, đồ học tập và vật dụng sinh viên, ngay trong cộng đồng.</p>
          <div className="market-hero-actions">
            <button className="market-primary-button" onClick={() => document.getElementById('market-listings')?.scrollIntoView({ behavior: 'smooth' })}>Khám phá đồ pass <ArrowUpRight size={17}/></button>
            {currentUser.role === 'seller' && <button className="market-secondary-button" onClick={() => setListingOpen(true)}><Plus size={17}/> Đăng món đồ</button>}
          </div>
          <div className="market-hero-proof"><span><ShieldCheck size={15}/> Tin đăng từ người dùng</span><span><PackageCheck size={15}/> Tiết kiệm, tái sử dụng</span></div>
        </div>
        <div className="market-hero-art" aria-hidden="true">
          <div className="market-orbit orbit-one"/><div className="market-orbit orbit-two"/>
          <div className="market-hero-object object-book"><BookMarked size={58}/><span>BOOKS</span></div>
          <div className="market-hero-object object-laptop"><Laptop size={54}/><span>TECH</span></div>
          <div className="market-hero-object object-bag"><Backpack size={52}/><span>CAMPUS</span></div>
          <div className="market-hero-spark spark-one">✳</div><div className="market-hero-spark spark-two">✦</div>
        </div>
      </section>

      <section className="market-category-section market-reveal">
        <div className="market-section-heading"><div><span className="market-eyebrow">CHỌN THEO NHU CẦU</span><h2>Khám phá danh mục</h2></div><span className="market-total-count">{products.length} tin đang hiển thị</span></div>
        <div className="market-category-grid">
          <button className={category === 'all' ? 'market-category-card active' : 'market-category-card'} onClick={() => setCategory('all')}>
            <span className="market-category-icon all-icon"><ShoppingBag size={22}/></span><span><b>Tất cả</b><small>{products.length} món đồ</small></span>
          </button>
          {CATEGORIES.map(({ id, name, detail, Icon }) => (
            <button key={id} className={category === id ? 'market-category-card active' : 'market-category-card'} onClick={() => setCategory(id)}>
              <span className={'market-category-icon category-' + id}><Icon size={22}/></span><span><b>{name}</b><small>{counts[id] || 0} tin · {detail}</small></span>
            </button>
          ))}
        </div>
      </section>

      <section className="market-results-section market-reveal" id="market-listings">
        <div className="market-results-heading">
          <div><span className="market-eyebrow">GIAN HÀNG CỘNG ĐỒNG</span><h2>{selectedCategory?.name || 'Đồ đang được pass'} <span>{visibleProducts.length}</span></h2></div>
          <div className="market-toolbar">
            <label className="market-search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm sách, laptop, máy tính..." />{search && <button type="button" onClick={() => setSearch('')} aria-label="Xóa tìm kiếm"><X size={15}/></button>}</label>
            <label className="market-sort"><SlidersHorizontal size={15}/><select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sắp xếp sản phẩm"><option value="newest">Mới đăng</option><option value="price-low">Giá thấp đến cao</option><option value="price-high">Giá cao đến thấp</option></select></label>
          </div>
        </div>
        {loading ? <div className="market-product-grid">{Array.from({ length: 6 }, (_, index) => <div className="market-skeleton-card" key={index}><div/><span/><i/></div>)}</div>
          : visibleProducts.length ? <div className="market-product-grid">{visibleProducts.map((product) =>
              <ProductCard key={product.id} product={product} currentUser={currentUser} onOpen={setSelectedProduct}
                favorite={favorites.includes(product.id)} onFavorite={toggleFavorite}/>)}</div>
          : <div className="market-empty-state"><div className="market-empty-icon"><ShoppingBag size={29}/></div><h3>{emptyTitle}</h3>
              <p>{search ? 'Thử từ khóa khác hoặc bỏ dấu tiếng Việt để tìm nhanh hơn.' : 'Khi có người đăng bán trong danh mục này, món đồ sẽ xuất hiện ở đây.'}</p>
              {currentUser.role === 'seller' && !search && <button className="market-primary-button" onClick={() => setListingOpen(true)}><Plus size={17}/> Đăng món đầu tiên</button>}
              {category !== 'all' && <button className="market-text-button" onClick={() => setCategory('all')}>Xem tất cả danh mục</button>}
            </div>}
      </section>

      <footer className="market-footer"><span><ShieldCheck size={13}/> Ưu tiên giao dịch trực tiếp, kiểm tra hàng trước khi nhận.</span><span>{currentUser.role === 'seller' ? 'Bạn đang ở chế độ người bán.' : 'Bạn đang ở chế độ người mua.'}</span></footer>
      {selectedProduct && <ProductDetail product={selectedProduct} currentUser={currentUser} onClose={() => setSelectedProduct(null)}/>}
    </main>
  );
}
