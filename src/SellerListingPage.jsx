import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft, BadgeCheck, BookOpen, Camera, Check, ChevronDown,
  CircleHelp, FileImage, ImagePlus, Info, LoaderCircle, MapPin,
  PackageCheck, ShieldCheck, Trash2, UploadCloud, Video
} from 'lucide-react';

const CATEGORIES = {
  books: {
    label: 'Sách & giáo trình',
    groups: {
      'Giáo trình đại học': ['Giáo trình kế toán', 'Giáo trình kinh tế', 'Giáo trình luật', 'Giáo trình công nghệ thông tin', 'Giáo trình ngoại ngữ', 'Giáo trình chuyên ngành khác'],
      'Sách tham khảo': ['Sách kỹ năng học tập', 'Sách ngoại ngữ', 'Sách kinh doanh', 'Sách kỹ năng mềm'],
      'Sách văn học & giải trí': ['Tiểu thuyết', 'Truyện tranh', 'Truyện ngắn', 'Sách thiếu nhi'],
      'Sách giáo khoa': ['Sách giáo khoa', 'Sách bài tập', 'Sách ôn thi']
    }
  },
  study: {
    label: 'Đồ dùng học tập',
    groups: {
      'Dụng cụ học tập': ['Bút, thước, compa', 'Vở và sổ tay', 'Balo và túi đựng sách', 'Hộp bút', 'Dụng cụ mỹ thuật'],
      'Máy tính & thiết bị': ['Máy tính Casio', 'Máy tính cầm tay', 'Máy đọc sách', 'Máy ghi âm'],
      'Tài liệu học tập': ['Flashcard', 'Tài liệu ôn thi', 'Giấy và đồ thủ công']
    }
  },
  electronics: {
    label: 'Đồ điện tử',
    groups: {
      'Máy tính & Laptop': ['Laptop', 'Máy tính để bàn', 'Màn hình máy tính', 'Linh kiện & Phụ kiện máy tính'],
      'Điện thoại & Máy tính bảng': ['Điện thoại', 'Máy tính bảng', 'Máy đọc sách', 'Phụ kiện điện thoại'],
      'Thiết bị âm thanh': ['Tai nghe', 'Loa', 'Microphone'],
      'Phụ kiện điện tử': ['Chuột', 'Bàn phím', 'Sạc và cáp', 'USB và ổ cứng']
    }
  },
  dorm: {
    label: 'Đồ ký túc xá',
    groups: {
      'Đồ phòng ở': ['Đèn bàn', 'Quạt', 'Giá sách', 'Kệ để đồ', 'Chăn ga gối'],
      'Đồ gia dụng nhỏ': ['Ấm siêu tốc', 'Nồi cơm điện mini', 'Bình nước', 'Hộp đựng đồ'],
      'Đồ vệ sinh & tiện ích': ['Chổi và cây lau nhà', 'Móc treo', 'Giỏ đựng đồ']
    }
  },
  personal: {
    label: 'Đồ cá nhân',
    groups: {
      'Balo & túi': ['Balo đi học', 'Túi đeo chéo', 'Ví'],
      'Thời trang': ['Áo khoác', 'Giày dép', 'Đồng hồ', 'Phụ kiện thời trang'],
      'Đồ dùng cá nhân': ['Bình giữ nhiệt', 'Ô dù', 'Vật dụng cá nhân khác']
    }
  },
  vehicles: {
    label: 'Phương tiện',
    groups: {
      'Xe đạp': ['Xe đạp thể thao', 'Xe đạp thường', 'Xe đạp điện'],
      'Phương tiện cá nhân': ['Xe scooter', 'Phụ kiện xe đạp']
    }
  }
};

const CONDITIONS = [
  { value: 'Mới', title: 'Mới', detail: 'Chưa qua sử dụng, còn nguyên tem hoặc bao bì.' },
  { value: 'Như mới', title: 'Như mới', detail: 'Đã mở hộp nhưng chưa sử dụng hoặc gần như mới.' },
  { value: 'Tốt', title: 'Tốt', detail: 'Đã sử dụng, hoạt động tốt, có thể có xước nhẹ.' },
  { value: 'Trung bình', title: 'Trung bình', detail: 'Có dấu hiệu sử dụng hoặc lỗi nhỏ đã mô tả.' },
  { value: 'Kém', title: 'Kém', detail: 'Có hư hỏng hoặc thiếu sót, cần ghi rõ trong mô tả.' }
];

const MAX_FILES = 30;
const MB = 1024 * 1024;
const SUPPORTED_MEDIA = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'image/heic', 'image/heif', 'video/mp4', 'video/webm', 'video/quicktime', 'video/x-m4v', 'video/3gpp']);
const formatMoney = (value) => new Intl.NumberFormat('vi-VN').format(value || 0);
const parseMoney = (value) => Number(String(value).replace(/\D/g, '')) || 0;

function FieldError({ children }) {
  return children ? <p className="sell-error" role="alert">{children}</p> : null;
}

function MediaTile({ item, onRemove }) {
  return (
    <article className="sell-media-tile">
      {item.isImage
        ? <img src={item.url} alt={item.file.name} />
        : <div className="sell-video-preview"><video src={item.url} muted preload="metadata" /><span><Video size={18} /> Video</span></div>}
      <div className="sell-media-meta">
        <span title={item.file.name}>{item.file.name}</span>
        <button type="button" onClick={onRemove} aria-label={'Xóa ' + item.file.name}><Trash2 size={14} /></button>
      </div>
    </article>
  );
}

function SellerListingPage({ currentUser, onCreate, onBack }) {
  const [step, setStep] = useState(1);
  const [media, setMedia] = useState([]);
  const [category, setCategory] = useState('');
  const [group, setGroup] = useState('');
  const [subgroup, setSubgroup] = useState('');
  const [condition, setCondition] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [shipping, setShipping] = useState('');
  const [contact, setContact] = useState('');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const mediaRef = useRef(media);
  mediaRef.current = media;

  useEffect(() => () => {
    mediaRef.current.forEach((item) => URL.revokeObjectURL(item.url));
  }, []);

  const categoryData = category ? CATEGORIES[category] : null;
  const groups = categoryData ? Object.keys(categoryData.groups) : [];
  const subgroups = categoryData && group ? categoryData.groups[group] || [] : [];
  const categoryPath = [categoryData?.label, group, subgroup].filter(Boolean).join(' › ');
  const previewImage = media.find((item) => item.isImage);
  const priceNumber = parseMoney(price);

  const nameHint = useMemo(() => {
    if (category === 'books') return 'Gợi ý: Loại sách + tên sách + tác giả + tình trạng.';
    if (category === 'electronics') return 'Gợi ý: Loại sản phẩm + thương hiệu + model + tình trạng.';
    if (category === 'vehicles') return 'Gợi ý: Dòng xe + hãng + đời xe + tình trạng.';
    return 'Chọn danh mục để xem gợi ý đặt tên.';
  }, [category]);

  const addFiles = (incoming) => {
    const rejected = [];
    const accepted = [];
    for (const file of Array.from(incoming || [])) {
      const image = file.type.startsWith('image/');
      const video = file.type.startsWith('video/');
      if (!image && !video) rejected.push(file.name + ': chỉ nhận ảnh hoặc video.');
      else if (!SUPPORTED_MEDIA.has(file.type)) rejected.push(file.name + ': định dạng ảnh/video chưa được hỗ trợ.');
      else if (image && file.size > 10 * MB) rejected.push(file.name + ': ảnh vượt quá 10 MB.');
      else if (video && file.size > 150 * MB) rejected.push(file.name + ': video vượt quá 150 MB.');
      else if (mediaRef.current.length + accepted.length >= MAX_FILES) rejected.push(file.name + ': đã đủ 30 tệp.');
      else accepted.push({ file, url: URL.createObjectURL(file), isImage: image });
    }
    if (accepted.length) {
      setMedia((previous) => [...previous, ...accepted].slice(0, MAX_FILES));
      mediaRef.current = [...mediaRef.current, ...accepted].slice(0, MAX_FILES);
    }
    setErrors((previous) => ({ ...previous, media: rejected.join(' ') || (accepted.length ? '' : previous.media) }));
  };

  const removeMedia = (item) => {
    URL.revokeObjectURL(item.url);
    setMedia((previous) => previous.filter((entry) => entry !== item));
    mediaRef.current = mediaRef.current.filter((entry) => entry !== item);
  };

  const validateStepOne = () => {
    const next = {};
    if (!media.some((item) => item.isImage)) next.media = 'Bạn cần tải lên ít nhất một ảnh sản phẩm.';
    if (title.trim().length < 10 || title.trim().length > 90) next.title = 'Tên sản phẩm cần có từ 10 đến 90 ký tự.';
    if (!category || !group || (subgroups.length > 0 && !subgroup)) next.category = 'Vui lòng chọn đầy đủ danh mục sản phẩm.';
    if (!condition) next.condition = 'Vui lòng chọn tình trạng sản phẩm.';
    setErrors((previous) => ({ ...previous, media: next.media || (previous.media && previous.media.includes(':') ? previous.media : ''), title: next.title || '', category: next.category || '', condition: next.condition || '' }));
    return Object.keys(next).length === 0;
  };

  const isContactValid = () => {
    const value = contact.trim();
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) || /^(0|\+84)\d{9}$/.test(value.replace(/[\s.\-]/g, ''));
  };

  const validateStepTwo = () => {
    const next = {};
    if (description.trim().length < 20) next.description = 'Mô tả cần ít nhất 20 ký tự để người mua hiểu rõ sản phẩm.';
    if (priceNumber <= 0) next.price = 'Giá bán phải lớn hơn 0.';
    if (!shipping.trim()) next.shipping = 'Vui lòng nhập địa chỉ hoặc hình thức giao hàng.';
    if (!isContactValid()) next.contact = 'Nhập số điện thoại 10 số hoặc email hợp lệ.';
    setErrors((previous) => ({ ...previous, description: next.description || '', price: next.price || '', shipping: next.shipping || '', contact: next.contact || '' }));
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (validateStepOne()) {
      setStep(2);
      document.querySelector('.seller-listing-page')?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    if (step === 1) {
      goNext();
      return;
    }
    if (!validateStepTwo()) return;
    if (!validateStepOne()) {
      setStep(1);
      return;
    }

    setBusy(true);
    setSubmitError('');
    const result = await onCreate({
      category,
      categoryPath,
      title: title.trim(),
      price: priceNumber,
      description: description.trim(),
      shippingAddress: shipping.trim(),
      contact: contact.trim(),
      condition,
      files: media.map((item) => item.file)
    });
    setBusy(false);
    if (result?.ok) {
      setSuccess(true);
      document.querySelector('.seller-listing-page')?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      setSubmitError(result?.error || 'Không thể đăng tin. Vui lòng thử lại.');
    }
  };

  const resetForm = () => {
    media.forEach((item) => URL.revokeObjectURL(item.url));
    setMedia([]);
    mediaRef.current = [];
    setStep(1);
    setCategory('');
    setGroup('');
    setSubgroup('');
    setCondition('');
    setTitle('');
    setDescription('');
    setPrice('');
    setShipping('');
    setContact('');
    setErrors({});
    setTried({ 1: false, 2: false });
    setSuccess(false);
    setSubmitError('');
    document.querySelector('.seller-listing-page')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <main className="seller-listing-page">
      <div className="sell-atmosphere sell-atmosphere-one" />
      <div className="sell-atmosphere sell-atmosphere-two" />
      <header className="sell-topbar">
        <button className="sell-back-button" type="button" onClick={onBack}><ArrowLeft size={17} /><span>Gian hàng</span></button>
        <div className="sell-brand"><span className="sell-brand-mark"><ShoppingBagIcon /></span><span>DNU <b>MARKET</b></span></div>
        <div className="sell-account"><span className="sell-avatar">{(currentUser?.name || 'S').slice(0, 1).toUpperCase()}</span><span>{currentUser?.name || 'Người bán'}</span></div>
      </header>

      <div className="sell-page-wrap">
        {!success ? <>
          <section className="sell-heading">
            <div>
              <p className="sell-eyebrow">DNU MARKETPLACE · SELLER STUDIO</p>
              <h1>Đăng bán <span>thật dễ.</span></h1>
              <p>Thông tin rõ ràng, hình ảnh chân thực. Một tin đăng tốt bắt đầu từ những chi tiết nhỏ.</p>
            </div>
            <div className="sell-trust-pill"><ShieldCheck size={17} /> Giao dịch minh bạch</div>
          </section>

          <div className="sell-stepper" aria-label="Tiến trình đăng bán">
            <button type="button" className={step === 1 ? 'sell-step active' : 'sell-step complete'} onClick={() => setStep(1)}>
              <span className="sell-step-number">{step > 1 ? <Check size={15} /> : '01'}</span>
              <span><b>Thông tin sản phẩm</b><small>Hình ảnh, danh mục, tình trạng</small></span>
            </button>
            <span className={step === 2 ? 'sell-step-line filled' : 'sell-step-line'} />
            <button type="button" className={step === 2 ? 'sell-step active' : 'sell-step'} onClick={() => { if (step === 2) setStep(2); }}>
              <span className="sell-step-number">02</span>
              <span><b>Hoàn tất tin đăng</b><small>Mô tả, giá và giao hàng</small></span>
            </button>
          </div>

          <div className="sell-columns">
            <form className="sell-form" onSubmit={submit} noValidate>
              {step === 1 ? <>
                <section className="sell-card">
                  <div className="sell-card-heading">
                    <div className="sell-heading-icon"><Camera size={19} /></div>
                    <div><h2>Ảnh và video sản phẩm <i>*</i></h2><p>Hình ảnh thật giúp người mua tự tin hơn khi lựa chọn.</p></div>
                    <span className="sell-card-count">{media.length}/{MAX_FILES}</span>
                  </div>

                  <input id="sell-media-input" className="sell-hidden-input" type="file" accept="image/*,video/*" multiple onChange={(event) => { addFiles(event.target.files); event.target.value = ''; }} />
                  <label
                    className={dragging ? 'sell-dropzone is-dragging' : 'sell-dropzone'}
                    htmlFor="sell-media-input"
                    onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files); }}
                  >
                    <span className="sell-upload-icon"><UploadCloud size={25} /></span>
                    <b>Kéo thả ảnh hoặc video vào đây</b>
                    <span>hoặc <em>chọn tệp từ thiết bị</em></span>
                    <small>JPG, PNG, WEBP, HEIC, MP4, MOV · Ảnh tối đa 10 MB · Video tối đa 150 MB</small>
                  </label>
                  <FieldError>{errors.media}</FieldError>
                  {media.length > 0 && <div className="sell-media-grid">{media.map((item) => <MediaTile key={item.url} item={item} onRemove={() => removeMedia(item)} />)}</div>}
                  <div className="sell-media-tip"><Info size={16} /><span>Đăng từ 5 ảnh trở lên để người mua có góc nhìn đầy đủ về sản phẩm.</span></div>
                  <button className="sell-rules-toggle" type="button" aria-expanded={rulesOpen} onClick={() => setRulesOpen((value) => !value)}>
                    Quy tắc đăng ảnh <ChevronDown size={15} className={rulesOpen ? 'turned' : ''} />
                  </button>
                  {rulesOpen && <ul className="sell-rules">
                    <li>Chỉ dùng ảnh thật tự chụp, không dùng ảnh tải trên mạng.</li>
                    <li>Không để số điện thoại, email, watermark, website hoặc logo trên ảnh.</li>
                    <li>Mỗi ảnh chỉ nên thể hiện một sản phẩm.</li>
                    <li>Ảnh tối đa 10 MB, video tối đa 150 MB, không quá 30 tệp.</li>
                  </ul>}
                </section>

                <section className="sell-card">
                  <div className="sell-card-heading">
                    <div className="sell-heading-icon"><FileImage size={19} /></div>
                    <div><h2>Thông tin cơ bản <i>*</i></h2><p>Đặt tên dễ hiểu và chọn đúng danh mục.</p></div>
                  </div>

                  <label className="sell-label" htmlFor="sell-title">Tên sản phẩm <i>*</i></label>
                  <input id="sell-title" className="sell-input" aria-invalid={Boolean(errors.title)} value={title} maxLength={90} onChange={(event) => setTitle(event.target.value)} placeholder="Ví dụ: Honda Vision 2022 màu trắng, tình trạng tốt" />
                  <div className="sell-field-foot"><span>{nameHint}</span><span>{title.length}/90</span></div>
                  <FieldError>{errors.title}</FieldError>

                  <div className="sell-field-row">
                    <div className="sell-field-group">
                      <label className="sell-label" htmlFor="sell-category">Danh mục <i>*</i></label>
                      <select id="sell-category" className="sell-input" aria-invalid={Boolean(errors.category)} value={category} onChange={(event) => { setCategory(event.target.value); setGroup(''); setSubgroup(''); }}>
                        <option value="">Chọn danh mục</option>
                        {Object.entries(CATEGORIES).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}
                      </select>
                    </div>
                    <div className="sell-field-group">
                      <label className="sell-label" htmlFor="sell-group">Loại sản phẩm <i>*</i></label>
                      <select id="sell-group" className="sell-input" aria-invalid={Boolean(errors.category)} value={group} disabled={!groups.length} onChange={(event) => { setGroup(event.target.value); setSubgroup(''); }}>
                        <option value="">{category ? 'Chọn loại sản phẩm' : 'Chọn danh mục trước'}</option>
                        {groups.map((item) => <option key={item} value={item}>{item}</option>)}
                      </select>
                    </div>
                  </div>
                  {subgroups.length > 0 && <div className="sell-field-group sell-subgroup">
                    <label className="sell-label" htmlFor="sell-subgroup">Phân loại chi tiết</label>
                    <select id="sell-subgroup" className="sell-input" aria-invalid={Boolean(errors.category)} value={subgroup} onChange={(event) => setSubgroup(event.target.value)}>
                      <option value="">Chọn phân loại chi tiết</option>
                      {subgroups.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </div>}
                  <FieldError>{errors.category}</FieldError>
                  {category === 'books' && <div className="sell-book-warning"><BookOpen size={17} /><span>Vui lòng không đăng bán sách in lại hoặc sách vi phạm bản quyền.</span></div>}

                  <div className="sell-condition-head"><label className="sell-label">Tình trạng sản phẩm <i>*</i></label><span>Chọn đúng với thực tế</span></div>
                  <div className="sell-condition-grid">
                    {CONDITIONS.map((item) => <button key={item.value} type="button" className={condition === item.value ? 'sell-condition selected' : 'sell-condition'} onClick={() => setCondition(item.value)}>
                      <span className="sell-condition-check">{condition === item.value && <Check size={12} />}</span><b>{item.title}</b><small>{item.detail}</small>
                    </button>)}
                  </div>
                  <FieldError>{errors.condition}</FieldError>
                </section>

                <div className="sell-form-actions"><span><ShieldCheck size={16} /> Thông tin được kiểm tra trước khi đăng</span><button className="sell-primary-button" type="submit">Tiếp theo <ArrowLeft size={17} className="sell-arrow-forward" /></button></div>
              </> : <>
                <section className="sell-card">
                  <div className="sell-card-heading">
                    <div className="sell-heading-icon"><PackageCheck size={19} /></div>
                    <div><h2>Hoàn tất tin đăng</h2><p>Thêm mô tả, giá bán và thông tin giao dịch.</p></div>
                  </div>

                  <label className="sell-label" htmlFor="sell-description">Mô tả sản phẩm <i>*</i></label>
                  <textarea id="sell-description" className="sell-input sell-textarea" aria-invalid={Boolean(errors.description)} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={3000} placeholder="Mô tả chi tiết tình trạng, thông số, phụ kiện đi kèm và những điểm cần lưu ý..." />
                  <div className="sell-field-foot"><span>Mô tả trung thực giúp hạn chế hiểu nhầm.</span><span>{description.length}/3000</span></div>
                  <FieldError>{errors.description}</FieldError>

                  <label className="sell-label sell-spaced-label" htmlFor="sell-price">Giá bán (VNĐ) <i>*</i></label>
                  <div className="sell-price-wrap"><input id="sell-price" className="sell-input" aria-invalid={Boolean(errors.price)} inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value.replace(/[^\d.,]/g, ''))} onBlur={() => { if (priceNumber > 0) setPrice(formatMoney(priceNumber)); }} placeholder="Ví dụ: 150.000" /><span>₫</span></div>
                  <FieldError>{errors.price}</FieldError>

                  <label className="sell-label sell-spaced-label" htmlFor="sell-shipping">Địa chỉ / Hình thức giao hàng <i>*</i></label>
                  <div className="sell-input-with-icon"><MapPin size={17} /><input id="sell-shipping" className="sell-input" aria-invalid={Boolean(errors.shipping)} value={shipping} onChange={(event) => setShipping(event.target.value)} placeholder="Tỉnh/thành hoặc ghi chú giao hàng" /></div>
                  <FieldError>{errors.shipping}</FieldError>

                  <label className="sell-label sell-spaced-label" htmlFor="sell-contact">Liên hệ khách vãng lai <i>*</i></label>
                  <input id="sell-contact" className="sell-input" aria-invalid={Boolean(errors.contact)} value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Số điện thoại hoặc email" autoComplete="email" />
                  <FieldError>{errors.contact}</FieldError>
                </section>
                <div className="sell-form-actions sell-form-actions-split">
                  <button className="sell-secondary-button" type="button" onClick={() => setStep(1)}><ArrowLeft size={16} /> Quay lại</button>
                  <button className="sell-primary-button" type="submit" disabled={busy}>{busy ? <><LoaderCircle size={17} className="sell-spin" /> Đang đăng tin...</> : <>Đăng tin <Check size={17} /></>}</button>
                </div>
                {submitError && <div className="sell-submit-error" role="alert">{submitError}</div>}
              </>}
            </form>

            <aside className="sell-side-column">
              <section className="sell-preview-card">
                <div className="sell-preview-head"><span>XEM TRƯỚC TIN ĐĂNG</span><span className="sell-live-dot">LIVE</span></div>
                <div className="sell-preview-image">
                  {previewImage ? <img src={previewImage.url} alt="Xem trước sản phẩm" /> : <div><ImagePlus size={27} /><span>Ảnh sản phẩm sẽ hiển thị tại đây</span></div>}
                  <span className="sell-photo-counter">{media.filter((item) => item.isImage).length} ảnh</span>
                </div>
                <div className="sell-preview-content">
                  <span className="sell-preview-category">{categoryData?.label || 'Danh mục sản phẩm'}</span>
                  <h3>{title.trim() || 'Tên sản phẩm của bạn'}</h3>
                  <b>{priceNumber > 0 ? formatMoney(priceNumber) + ' ₫' : 'Giá bán'}</b>
                  <p>{categoryPath || 'Danh mục sẽ hiển thị ở đây'}</p>
                  <div className="sell-preview-seller"><span className="sell-avatar">{(currentUser?.name || 'S').slice(0, 1).toUpperCase()}</span><span><b>{currentUser?.name || 'Người bán'}</b><small>Người bán trên DNU Market</small></span><BadgeCheck size={16} /></div>
                </div>
              </section>

              <section className="sell-side-note">
                <div className="sell-side-note-icon"><ShieldCheck size={19} /></div>
                <div><b>Đăng bán có trách nhiệm</b><p>Thông tin và ảnh sản phẩm cần chính xác. Không đăng hàng giả, hàng cấm hoặc nội dung gây hiểu nhầm.</p></div>
              </section>

              <section className="sell-tips-card">
                <div><CircleHelp size={17} /><b>Mẹo để tin đăng nổi bật</b></div>
                <ul><li>Chụp ảnh ở nơi đủ sáng.</li><li>Nêu rõ khuyết điểm nếu sản phẩm đã qua sử dụng.</li><li>Đưa giá và cách giao hàng thật cụ thể.</li></ul>
              </section>
            </aside>
          </div>
        </> : <section className="sell-success-card">
          <div className="sell-success-icon"><Check size={34} /></div>
          <p className="sell-eyebrow">DNU MARKETPLACE · HOÀN TẤT</p>
          <h1>Tin đăng đã <span>lên gian hàng.</span></h1>
          <p>Sản phẩm đã được lưu và đồng bộ tới khu vực cửa hàng.</p>
          <div className="sell-success-summary">
            {previewImage && <img src={previewImage.url} alt={title} />}
            <div><span>{categoryPath}</span><b>{title}</b><strong>{formatMoney(priceNumber)} ₫</strong><small>{condition} · {media.length} tệp đã tải lên</small></div>
          </div>
          <div className="sell-success-actions"><button className="sell-secondary-button" type="button" onClick={onBack}>Về gian hàng <ArrowLeft size={16} className="sell-arrow-back" /></button><button className="sell-primary-button" type="button" onClick={resetForm}>Đăng sản phẩm khác <Check size={16} /></button></div>
        </section>}
      </div>
    </main>
  );
}

function ShoppingBagIcon() {
  return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 8h14l1 13H4L5 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>;
}

export default SellerListingPage;
