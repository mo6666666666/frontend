import { FormEvent, useMemo, useState, useEffect } from "react";
import { AuthMode, RegisterMethod, User } from "@/types/interview";
import { api } from "@/lib/api";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthed: (token: string, userData?: User) => void;
}

export function AuthModal({ open, onClose, onAuthed }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [registerMethod, setRegisterMethod] = useState<RegisterMethod>("email");
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [verifyCode, setVerifyCode] = useState("");
  const [errorText, setErrorText] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [codeSentSuccess, setCodeSentSuccess] = useState(false);

  const accountLabel = useMemo(
    () => (registerMethod === "email" ? "邮箱" : "手机号"),
    [registerMethod]
  );
  const accountHint = useMemo(() => {
    if (!account) {
      return "";
    }
    if (registerMethod === "email") {
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account) ? "" : "邮箱格式不正确";
    }
    return /^1\d{10}$/.test(account) ? "" : "手机号格式不正确";
  }, [account, registerMethod]);
  const passwordHint = useMemo(() => {
    if (!password) {
      return "";
    }
    return password.length >= 8 ? "" : "密码至少 8 位";
  }, [password]);
  const verifyHint = useMemo(() => {
    if (mode !== "register" || !verifyCode) {
      return "";
    }
    return verifyCode.length >= 4 ? "" : "验证码至少 4 位";
  }, [mode, verifyCode]);

  // 倒计时计时器
  useEffect(() => {
    console.log('useEffect countdown timer', { open, countdown });
    if (!open) {
      // 模态框关闭时重置倒计时和成功状态
      if (countdown > 0) {
        setCountdown(0);
      }
      setCodeSentSuccess(false);
      return;
    }

    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, open]);

  if (!open) {
    return null;
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCodeSentSuccess(false);
    if (accountHint || passwordHint || verifyHint) {
      setErrorText(accountHint || passwordHint || verifyHint);
      setCodeSentSuccess(false);
      return;
    }
    if (!account || !password) {
      setErrorText("请输入完整账号与密码");
      setCodeSentSuccess(false);
      return;
    }
    if (mode === "register" && !verifyCode) {
      setErrorText("注册时请填写验证码");
      setCodeSentSuccess(false);
      return;
    }

    setLoading(true);
    setErrorText("");

    try {
      if (mode === "login") {
        const result = await api.login({ account, password });
        // 登录成功，可以存储 token 等
        console.log("登录成功:", result);
        // 尝试获取用户资料
        let userData;
        try {
          // 先存储token，这样getUserProfile可以获取到
          localStorage.setItem('auth_token', result.token);
          const basicUser = {
            id: result.userId,
            email: result.email,
            phone: result.phone,
            nickname: account.includes('@') ? account.split('@')[0] : account,
            createdAt: Date.now(),
            updatedAt: Date.now()
          } as User;
          localStorage.setItem('auth_user', JSON.stringify(basicUser));
          userData = await api.getUserProfile();
        } catch (profileError) {
          console.warn("获取用户资料失败:", profileError);
          // 创建基本用户对象
          userData = { id: result.userId, nickname: account.split('@')[0], createdAt: Date.now(), updatedAt: Date.now() };
        }
        onAuthed(result.token, userData);
        onClose();
      } else {
        // 注册
        const result = await api.register({
          method: registerMethod,
          account,
          password,
          verifyCode,
        });
        console.log("注册成功:", result);
        // 注册成功后直接登录
        const loginResult = await api.login({ account, password });
        localStorage.setItem('auth_token', loginResult.token);
        const basicUser = {
          id: loginResult.userId,
          email: loginResult.email,
          phone: loginResult.phone,
          nickname: account.includes('@') ? account.split('@')[0] : account,
          createdAt: Date.now(),
          updatedAt: Date.now()
        } as User;
        localStorage.setItem('auth_user', JSON.stringify(basicUser));
        // 创建基本用户对象
        const userData = { id: result.userId || loginResult.userId, nickname: account.split('@')[0], createdAt: Date.now(), updatedAt: Date.now() };
        onAuthed(loginResult.token, userData);
        onClose();
      }
    } catch (error: any) {
      console.error("认证失败:", error);
      setErrorText(error.message || "认证失败，请重试");
      setCodeSentSuccess(false);
    } finally {
      setLoading(false);
    }
  };

  // 发送验证码函数
  const sendVerificationCode = async () => {
    console.log('sendVerificationCode called', { account, accountHint, countdown });
    if (!account) {
      setErrorText("请输入邮箱或手机号");
      setCodeSentSuccess(false);
      return;
    }
    if (accountHint) {
      setErrorText(accountHint);
      setCodeSentSuccess(false);
      return;
    }
    if (countdown > 0) {
      setErrorText(`请等待 ${countdown} 秒后再发送验证码`);
      setCodeSentSuccess(false);
      return;
    }

    setSendingCode(true);
    setErrorText("");
    setCodeSentSuccess(false);

    try {
      const result = await api.sendVerificationCode(account);
      console.log('sendVerificationCode result:', result);
      if (result.success) {
        // 开始120秒倒计时
        setCountdown(120);
        // 使用后端返回的具体消息
        setErrorText(result.message || "验证码已发送，请查收");
        setCodeSentSuccess(true);
      } else {
        setErrorText(result.message || "发送验证码失败");
        setCodeSentSuccess(false);
      }
    } catch (error: any) {
      console.error("发送验证码失败:", error);
      setErrorText(error.message || "发送验证码失败，请重试");
      setCodeSentSuccess(false);
    } finally {
      setSendingCode(false);
    }
  };

  return (
    <div className="modal-mask">
      <div className="modal-card">
        <div className="modal-head">
          <div>
            <strong>{mode === "login" ? "登录后继续操作" : "注册账号开始面试"}</strong>
            <p>支持邮箱与手机号注册，快速体验AI模拟面试</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} title="关闭">
            ✕
          </button>
        </div>
        <div className="modal-tabs">
          <button
            className={mode === "login" ? "active" : ""}
            type="button"
            onClick={() => {
              if (loading) return;
              setMode("login");
              setErrorText("");
            }}
            disabled={loading}
            title="登录"
          >
            登录
          </button>
          <button
            className={mode === "register" ? "active" : ""}
            type="button"
            onClick={() => {
              if (loading) return;
              setMode("register");
              setErrorText("");
            }}
            disabled={loading}
            title="注册"
          >
            注册
          </button>
        </div>

        {mode === "register" ? (
          <div className="inner-tabs">
            <button
              className={registerMethod === "email" ? "active" : ""}
              type="button"
              onClick={() => {
                if (loading) return;
                setRegisterMethod("email");
              }}
              disabled={loading}
              title="邮箱注册"
            >
              邮箱注册
            </button>
            <button
              className={registerMethod === "phone" ? "active" : ""}
              type="button"
              onClick={() => {
                if (loading) return;
                setRegisterMethod("phone");
              }}
              disabled={loading}
              title="手机注册"
            >
              手机注册
            </button>
          </div>
        ) : null}

        <form onSubmit={submit} className="auth-form">
          <label>
            {accountLabel}
            <input
              value={account}
              onChange={(event) => setAccount(event.target.value)}
              placeholder={registerMethod === "email" ? "name@example.com" : "请输入手机号"}
              aria-invalid={Boolean(accountHint)}
              disabled={loading}
            />
          </label>
          {accountHint ? <div className="auth-inline-tip">{accountHint}</div> : null}
          <label>
            密码
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="请输入密码"
              aria-invalid={Boolean(passwordHint)}
              disabled={loading}
            />
          </label>
          {passwordHint ? <div className="auth-inline-tip">{passwordHint}</div> : null}
          {mode === "register" ? (
            <div className="verify-code-group">
              <label>
                验证码
                <div className="verify-code-input-wrapper">
                  <input
                    value={verifyCode}
                    onChange={(event) => setVerifyCode(event.target.value)}
                    placeholder="请输入验证码"
                    aria-invalid={Boolean(verifyHint)}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={sendVerificationCode}
                    disabled={loading || sendingCode || countdown > 0}
                    className="send-code-btn"
                    title={sendingCode ? "发送中..." : (countdown > 0 ? `重新发送验证码（剩余${countdown}秒）` : `发送验证码到${registerMethod === "email" ? "邮箱" : "手机"}`)}
                  >
                    {sendingCode ? "发送中..." : (countdown > 0 ? `重新发送（${countdown}秒）` : "发送验证码")}
                  </button>
                </div>
              </label>
            </div>
          ) : null}
          {verifyHint ? <div className="auth-inline-tip">{verifyHint}</div> : null}
          {errorText ? <div className={codeSentSuccess ? "auth-success" : "auth-error"}>{errorText}</div> : null}
          <div className="auth-footnote">
            {mode === "login"
              ? "未注册账号？切换到注册并选择邮箱/手机方式。"
              : "注册即代表你同意平台用户协议与隐私条款。"}
          </div>
          <div className="auth-actions">
            <button type="button" onClick={onClose} className="ghost" disabled={loading} title="取消">
              取消
            </button>
            <button type="submit" disabled={loading} title={mode === "login" ? "登录" : "注册"}>
              {loading ? "处理中..." : (mode === "login" ? "立即登录" : "完成注册")}
            </button>
          </div>
          <div className="oauth-group">
            <button type="button" aria-label="微信登录" disabled={loading} title="微信登录">
              微
            </button>
            <button type="button" aria-label="GitHub登录" disabled={loading} title="GitHub登录">
              G
            </button>
            <button type="button" aria-label="Google登录" disabled={loading} title="Google登录">
              Gg
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
