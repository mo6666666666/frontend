import { useState, FormEvent, useRef } from "react";
import { User, UserUpdatePayload } from "@/types/interview";
import { api } from "@/lib/api";

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  onUpdate: (updatedUser: User) => void;
}

export function ProfileModal({ open, onClose, user, onUpdate }: ProfileModalProps) {
  const [nickname, setNickname] = useState(user?.nickname || "");
  const [avatar, setAvatar] = useState(user?.avatar || "");
  const [loading, setLoading] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [successText, setSuccessText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  // 重置表单状态
  const resetForm = () => {
    setNickname(user?.nickname || "");
    setAvatar(user?.avatar || "");
    setErrorText('');
    setSuccessText('');
  };

  // 当模态框打开或用户数据变化时重置表单
  if (open && nickname !== (user?.nickname || "")) {
    resetForm();
  }

  const handleAvatarUpload = async (file: File) => {
    if (!user) return;

    setIsUploading(true);
    setErrorText('');
    setSuccessText('');

    try {
      // 检查文件类型和大小
      if (!file.type.startsWith('image/')) {
        throw new Error('请选择图片文件');
      }
      if (file.size > 5 * 1024 * 1024) { // 5MB
        throw new Error('图片大小不能超过5MB');
      }

      const result = await api.uploadAvatar(file);
      setAvatar(result.avatarUrl);
      setSuccessText('头像上传成功');
    } catch (error: any) {
      setErrorText(error.message || '头像上传失败');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;

    if (!nickname.trim()) {
      setErrorText('昵称不能为空');
      return;
    }

    setLoading(true);
    setErrorText('');
    setSuccessText('');

    try {
      const payload: UserUpdatePayload = {};
      if (nickname !== user.nickname) {
        payload.nickname = nickname;
      }
      if (avatar !== user.avatar) {
        payload.avatar = avatar;
      }

      if (Object.keys(payload).length > 0) {
        const updatedUser = await api.updateUserProfile(payload);
        onUpdate(updatedUser);
        setSuccessText('资料更新成功');
      } else {
        setSuccessText('没有修改内容');
      }
    } catch (error: any) {
      setErrorText(error.message || '更新失败');
    } finally {
      setLoading(false);
    }
  };

  if (!open || !user) {
    return null;
  }

  return (
    <div className="modal-mask">
      <div className="modal-card">
        {/* 模态框头部 */}
        <div className="modal-head">
          <div>
            <strong>编辑个人资料</strong>
            <p>更新您的头像和昵称</p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            title="关闭"
            disabled={loading}
          >
            ✕
          </button>
        </div>

        {/* 表单内容 */}
        <form onSubmit={handleSubmit} className="auth-form">
          {/* 头像上传区域 */}
          <div className="avatar-upload-section">
            <div className="avatar-preview">
              {avatar ? (
                <img src={avatar} alt="头像预览" className="avatar-preview-image" />
              ) : (
                <div className="avatar-placeholder">
                  {nickname.charAt(0)?.toUpperCase() || user.nickname?.charAt(0)?.toUpperCase() || '👤'}
                </div>
              )}
            </div>
            <button
              type="button"
              className="upload-avatar-btn"
              onClick={() => fileInputRef.current?.click()}
              disabled={loading || isUploading}
            >
              {isUploading ? '上传中...' : '更换头像'}
            </button>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  handleAvatarUpload(file);
                  // 清除文件输入，允许重复选择相同文件
                  e.target.value = '';
                }
              }}
            />
            <div className="upload-hint">
              支持 JPG、PNG 格式，最大 5MB
            </div>
          </div>

          {/* 昵称输入 */}
          <label>
            昵称
            <input
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="请输入昵称"
              disabled={loading}
              maxLength={20}
            />
          </label>
          <div className="hint-text">昵称不能超过20个字符</div>

          {/* 错误/成功提示 */}
          {errorText && <div className="auth-error">{errorText}</div>}
          {successText && <div className="auth-success">{successText}</div>}

          {/* 操作按钮 */}
          <div className="auth-actions">
            <button type="button" onClick={onClose} className="ghost" disabled={loading}>
              取消
            </button>
            <button type="submit" disabled={loading || isUploading}>
              {loading ? '保存中...' : '保存更改'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}