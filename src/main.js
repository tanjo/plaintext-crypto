import './style.css';
import CryptoJS from "crypto-js";

document.querySelector('#app').innerHTML = `
  <h1>平文暗号化・復号</h1>
  <form id="cryptoForm" autocomplete="off">
    <label for="password">パスワード</label>
    <input id="password" type="text" placeholder="パスワードを入力" />

    <label for="plaintext">平文</label>
    <input id="plaintext" type="text" placeholder="平文を入力" />
    <button id="encryptBtn" type="button">暗号化</button>

    <label for="ciphertext">暗号文</label>
    <input id="ciphertext" type="text" placeholder="暗号文を入力" />
    <button id="decryptBtn" type="button">復号</button>

    <p id="result"></p>
  </form>
`;

const passwordInput = document.getElementById("password");
const plaintextInput = document.getElementById("plaintext");
const ciphertextInput = document.getElementById("ciphertext");
const result = document.getElementById("result");

// echo -n "平文の文字列" | openssl enc -aes-256-cbc -e -k "パスワード" -pbkdf2 | base64
// と同じ動作にする
document.getElementById("encryptBtn").onclick = function() {
  const password = passwordInput.value;
  const plaintext = plaintextInput.value;
  if (!password || !plaintext) {
    result.textContent = "パスワードと平文を入力してください";
    return;
  }
  // OpenSSL互換のPBKDF2で鍵とIVを生成
  const salt = CryptoJS.lib.WordArray.random(8);
  const keyIv = CryptoJS.PBKDF2(password, salt, {
    keySize: 256 / 32 + 128 / 32, // 32 bytes key + 16 bytes IV = 48 bytes
    iterations: 10000,
    hasher: CryptoJS.algo.SHA256
  });
  const key = CryptoJS.lib.WordArray.create(keyIv.words.slice(0, 8)); // 32 bytes
  const iv = CryptoJS.lib.WordArray.create(keyIv.words.slice(8, 12)); // 16 bytes

  // 暗号化
  const encrypted = CryptoJS.AES.encrypt(plaintext, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7
  });

  // OpenSSL互換のヘッダ付きバイナリをbase64化
  // [ "Salted__" (8 bytes) | salt (8 bytes) | ciphertext ]
  const saltedPrefix = CryptoJS.enc.Utf8.parse("Salted__");
  const encryptedData = saltedPrefix.concat(salt).concat(encrypted.ciphertext);
  const base64 = CryptoJS.enc.Base64.stringify(encryptedData);

  ciphertextInput.value = base64;
  result.textContent = "暗号化成功";
};

// echo "暗号化された文字列" | base64 --decode | openssl enc -aes-256-cbc -d -k "パスワード" -pbkdf2
// と同じ動作にする
document.getElementById("decryptBtn").onclick = function() {
  const password = passwordInput.value;
  const ciphertext = ciphertextInput.value;
  if (!password || !ciphertext) {
    result.textContent = "パスワードと暗号文を入力してください";
    return;
  }
  try {
    // base64デコード
    const encryptedData = CryptoJS.enc.Base64.parse(ciphertext);

    // "Salted__"ヘッダとsaltを抽出
    const saltedPrefix = CryptoJS.enc.Utf8.parse("Salted__");
    const header = CryptoJS.lib.WordArray.create(encryptedData.words.slice(0, 2), 8);
    if (header.toString() !== saltedPrefix.toString()) {
      result.textContent = "OpenSSL形式の暗号文ではありません";
      return;
    }
    const salt = CryptoJS.lib.WordArray.create(encryptedData.words.slice(2, 4), 8);

    // PBKDF2でkeyとIVを生成
    const keyIv = CryptoJS.PBKDF2(password, salt, {
      keySize: 256 / 32 + 128 / 32, // 32 bytes key + 16 bytes IV = 48 bytes
      iterations: 10000,
      hasher: CryptoJS.algo.SHA256
    });
    const key = CryptoJS.lib.WordArray.create(keyIv.words.slice(0, 8)); // 32 bytes
    const iv = CryptoJS.lib.WordArray.create(keyIv.words.slice(8, 12)); // 16 bytes

    // ciphertext部分のみ抽出
    const ciphertextWA = CryptoJS.lib.WordArray.create(
      encryptedData.words.slice(4),
      encryptedData.sigBytes - 16
    );

    // 復号
    const decrypted = CryptoJS.AES.decrypt(
      { ciphertext: ciphertextWA },
      key,
      {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
      }
    );
    const plaintext = decrypted.toString(CryptoJS.enc.Utf8);
      if (plaintext) {
        result.innerHTML = `
          <div style="margin: 16px 0 0 0; padding: 0; display: flex; flex-direction: column; align-items: stretch; gap: 8px;">
            <div id="decryptedText" style="font-size: 1.1em; background: #f5f5f5; color: #222; padding: 12px 16px; border-radius: 8px; border: 1px solid #e0e0e0; word-break: break-all; font-family: 'Menlo', 'monospace'; width: 100%; box-sizing: border-box;">${plaintext}</div>
            <div style="display: flex; justify-content: center;">
              <button id="copyDecryptedBtn" type="button" style="background: #1976d2; color: #fff; border: none; border-radius: 6px; padding: 6px 20px; font-size: 1em; cursor: pointer; font-weight: 500; margin-top: 2px; margin-bottom: 0;">コピー</button>
            </div>
          </div>
        `;
        const copyBtn = document.getElementById('copyDecryptedBtn');
        copyBtn.onclick = function() {
          const text = document.getElementById('decryptedText').textContent;
          navigator.clipboard.writeText(text).then(() => {
            copyBtn.textContent = 'コピー済み!';
            copyBtn.style.background = '#43a047';
            setTimeout(() => {
              copyBtn.textContent = 'コピー';
              copyBtn.style.background = '#1976d2';
            }, 1200);
          });
        };
      } else {
        result.textContent = "復号失敗";
      }
  } catch (e) {
    result.textContent = "復号エラー";
  }
};
