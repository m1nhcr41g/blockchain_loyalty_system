import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { ArrowLeft, Save, Upload } from 'lucide-react';
import rewardApi from '../../api/rewardApi';
import './ProductPages.css';

export default function RewardFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    rewardName: '',
    description: '',
    requiredPoint: '',
    quantity: '0',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    const loadDetail = async () => {
      try {
        const res = await rewardApi.getById(id);
        const data = res.data?.data || res.data;
        setFormData({
          rewardName: data.rewardName || '',
          description: data.description || '',
          requiredPoint: data.requiredPoint !== undefined ? String(data.requiredPoint) : '',
          quantity: data.quantity !== undefined ? String(data.quantity) : '0',
        });
        if (data.imageUrl) {
          setPreviewUrl(
            data.imageUrl.startsWith('http')
              ? data.imageUrl
              : `http://localhost:5000${data.imageUrl}`
          );
        }
      } catch (err) {
        setErrorMsg(err.response?.data?.message || 'Không tải được thông tin quà tặng.');
      }
    };
    loadDetail();
  }, [id, isEdit]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanName = formData.rewardName.trim();
    const parsedPoint = Number(formData.requiredPoint);
    const parsedQty = formData.quantity === '' ? 0 : Number(formData.quantity);

    if (!cleanName) {
      setErrorMsg('Tên quà tặng không được để trống.');
      return;
    }
    if (!Number.isInteger(parsedPoint) || parsedPoint <= 0) {
      setErrorMsg('Số điểm quy đổi phải là số nguyên lớn hơn 0.');
      return;
    }
    if (!Number.isInteger(parsedQty) || parsedQty < 0) {
      setErrorMsg('Số lượng tồn kho phải là số nguyên lớn hơn hoặc bằng 0.');
      return;
    }

    const payload = new FormData();
    payload.append('rewardName', cleanName);
    payload.append('description', formData.description.trim());
    payload.append('requiredPoint', parsedPoint);
    payload.append('quantity', parsedQty);
    if (imageFile) {
      // Lưu ý: đổi 'image' nếu middleware uploadRewardImage của bạn dùng tên field khác (vd: 'rewardImage')
      payload.append('image', imageFile);
    }

    setLoading(true);
    try {
      if (isEdit) {
        await rewardApi.update(id, payload);
      } else {
        await rewardApi.create(payload);
      }
      navigate('/admin/rewards');
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Lưu thông tin quà tặng thất bại!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-top-bar">
        <div>
          <h2 className="page-heading">{isEdit ? 'Chỉnh sửa quà đổi thưởng' : 'Thêm quà đổi thưởng mới'}</h2>
          <p className="page-subtext">
            {isEdit
              ? 'Cập nhật thông tin quà tặng, mức điểm quy đổi và số lượng tồn kho.'
              : 'Tạo quà tặng đổi điểm mới dành cho khách hàng thành viên.'}
          </p>
        </div>
        <button className="btn-outline" onClick={() => navigate('/admin/rewards')}>
          <ArrowLeft size={16} /> Quay lại danh sách
        </button>
      </div>

      <div className="white-card" style={{ maxWidth: '680px' }}>
        {errorMsg && (
          <div
            style={{
              backgroundColor: '#fdecea',
              color: '#b71c1c',
              padding: '10px 14px',
              borderRadius: '8px',
              marginBottom: '16px',
              fontSize: '14px',
            }}
          >
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
              Tên quà tặng <span style={{ color: '#b71c1c' }}>*</span>
            </label>
            <input
              type="text"
              className="form-control"
              placeholder="VD: Ly giữ nhiệt inox, Túi tote..."
              value={formData.rewardName}
              onChange={(e) => setFormData({ ...formData, rewardName: e.target.value })}
              required
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '16px',
              marginBottom: '16px',
            }}
          >
            <div className="form-group">
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
                Điểm quy đổi <span style={{ color: '#b71c1c' }}>*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                className="form-control"
                placeholder="VD: 100"
                value={formData.requiredPoint}
                onChange={(e) => setFormData({ ...formData, requiredPoint: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
                Số lượng tồn kho
              </label>
              <input
                type="number"
                min="0"
                step="1"
                className="form-control"
                placeholder="VD: 50"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
              Mô tả quà tặng
            </label>
            <textarea
              rows="3"
              className="form-control"
              placeholder="Mô tả chi tiết quà tặng..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div className="form-group" style={{ marginBottom: '22px' }}>
            <label style={{ display: 'block', fontWeight: 600, marginBottom: '6px' }}>
              Hình ảnh quà tặng
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Xem trước"
                  style={{
                    width: '72px',
                    height: '72px',
                    objectFit: 'cover',
                    borderRadius: '10px',
                    border: '1px solid #efe7dc',
                  }}
                />
              )}
              <label
                className="btn-outline"
                style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Upload size={16} /> Chọn hình ảnh
                <input type="file" accept="image/*" hidden onChange={handleFileChange} />
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button type="submit" className="btn-gold" disabled={loading}>
              <Save size={16} /> {loading ? 'Đang lưu...' : isEdit ? 'Cập nhật quà tặng' : 'Tạo quà tặng'}
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => navigate('/admin/rewards')}
            >
              Hủy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}