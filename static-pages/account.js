window.pagesAccount = (() => {
  const config = window.pagesConfig;
  const home = new URL('./', location.href).href;
  const callback = new URLSearchParams(location.hash.slice(1));
  const callbackError = callback.has('error') || new URLSearchParams(location.search).has('error');

  const client = config.url && config.key && window.supabase
    ? window.supabase.createClient(config.url, config.key, {
        auth: { flowType: 'implicit', storageKey: 'ciyu-auth:' + new URL(home).pathname },
        global: {
          fetch: (input, init) => fetch(input, {
            ...init,
            signal: init?.signal
              ? AbortSignal.any([init.signal, AbortSignal.timeout(12000)])
              : AbortSignal.timeout(12000),
          }),
        },
      })
    : null;
  async function recovery() {
    if (!client || callback.get('type') !== 'recovery' || !callback.has('access_token')) return false;
    const { error } = await client.auth.initialize();
    return !error;
  }

  async function session() {
    if (!client) return null;
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  async function read(current) {
    const { data: row, error } = await client.from('learning_progress')
      .select('revision,payload').eq('owner', current.user.id).maybeSingle();
    if (error) throw error;
    return { user: current.user.id, name: current.user.email, rev: row?.revision ?? 0, data: row ? JSON.parse(row.payload) : null };
  }

  async function write(user, rev, payload) {
    const current = await session();
    if (current?.user.id !== user) throw new Error('登录已变更，请重新连接');
    const table = client.from('learning_progress');
    const query = rev === 0
      ? table.insert({ owner: user, revision: 1, payload })
      : table.update({ revision: rev + 1, payload }).eq('owner', user).eq('revision', rev);
    const { data, error } = await query.select('revision').maybeSingle();
    if (rev === 0 && error?.code === '23505') return null;
    if (error) throw error;
    return data?.revision ?? null;
  }

  function errorText(error) {
    const messages = {
      invalid_credentials: '邮箱或密码有误。',
      email_not_confirmed: '请先通过邮件确认邮箱。',
      weak_password: '密码过弱，请换一个更强的密码。',
      over_email_send_rate_limit: '邮件发送过于频繁，请稍后重试。',
      over_request_rate_limit: '请求过于频繁，请稍后重试。',
      signup_disabled: '当前未开放注册。',
      otp_expired: '邮件链接已失效，请重新申请。',
      same_password: '请使用一个与当前密码不同的新密码。',
    };
    return messages[error.code] || '操作未完成，请稍后重试。';
  }

  function form(panel, mode = 'login', email = '', transfers = []) {
    panel.replaceChildren();
    const titles = { login: '登录同步', signup: '注册账号', reset: '找回密码', recovery: '设置新密码' };
    function add(parent, tag, content) {
      const element = document.createElement(tag);
      element.textContent = content;
      parent.append(element);
      return element;
    }
    add(panel, 'h2', titles[mode]);
    if (!client) {
      add(panel, 'p', '邮箱登录尚未配置。学习进度保存在此浏览器。');
      addTransfers();
      action('关闭', () => panel.close());
      return;
    }
    if (mode === 'login') add(panel, 'p', '用同一账号登录，即可在其他设备继续学习。');
    const fields = add(panel, 'form', '');
    function input(label, type, autocomplete) {
      const field = add(add(fields, 'label', label), 'input', '');
      field.type = type;
      field.autocomplete = autocomplete;
      field.required = true;
      return field;
    }
    const address = mode !== 'recovery' ? input('邮箱', 'email', 'username') : null;
    if (address) address.value = email;
    const password = mode !== 'reset'
      ? input(mode === 'recovery' ? '新密码' : '密码', 'password', mode === 'login' ? 'current-password' : 'new-password')
      : null;
    if (password && mode !== 'login') password.minLength = 6;
    const message = add(fields, 'p', callbackError ? '邮件链接已失效或无法使用，请重新申请。' : '');
    message.setAttribute('role', 'status');
    const submit = add(fields, 'button', mode === 'reset' ? '发送重置邮件' : mode === 'recovery' ? '保存新密码' : titles[mode]);
    submit.className = 'btn action';

    function action(label, onClick) {
      const button = add(panel, 'button', label);
      button.type = 'button';
      button.onclick = onClick;
    }
    if (mode === 'login') {
      action('注册账号', () => form(panel, 'signup', address.value, transfers));
      action('忘记密码', () => form(panel, 'reset', address.value, transfers));
      addTransfers();
    } else if (mode !== 'recovery') action('返回登录', () => form(panel, 'login', address.value, transfers));
    if (mode !== 'recovery') action('关闭', () => panel.close());

    function addTransfers() {
      for (const [label, handler] of transfers) action(label, handler);
    }

    fields.onsubmit = async event => {
      event.preventDefault();
      submit.disabled = true;
      for (const button of panel.querySelectorAll(':scope > button')) button.disabled = true;
      message.textContent = '';
      try {
        let result;
        if (mode === 'recovery') {
          result = await client.auth.updateUser({ password: password.value });
        } else if (mode === 'reset') {
          result = await client.auth.resetPasswordForEmail(address.value.trim(), { redirectTo: home });
        } else {
          const credentials = { email: address.value.trim(), password: password.value };
          result = mode === 'signup'
            ? await client.auth.signUp({ ...credentials, options: { emailRedirectTo: home } })
            : await client.auth.signInWithPassword(credentials);
        }
        if (result.error) throw result.error;
        if (mode === 'recovery' || result.data?.session) {
          location.replace(home);
        } else {
          message.textContent = mode === 'signup'
            ? '请查收验证邮件并打开链接，完成注册。'
            : '如果此邮箱已注册，你会收到密码重置邮件。';
        }
      } catch (error) {
        message.textContent = errorText(error);
      } finally {
        submit.disabled = false;
        for (const button of panel.querySelectorAll(':scope > button')) button.disabled = false;
      }
    };
  }

  return {
    home, session, read, write, form, callbackError,
    recovery,
    signOut: async () => {
      const { error } = await client.auth.signOut({ scope: 'local' });
      if (error) throw error;
      location.replace(home);
    },
  };
})();
