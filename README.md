# plaintext-crypto

平文をパスワードでAES暗号化・復号できます。
OpenSSL互換の形式で暗号化・復号が可能です。

## 機能
- パスワードと平文を入力して暗号化（OpenSSL互換のBase64形式）
- 暗号文とパスワードを入力して復号
- 復号結果をワンクリックでコピー

## 技術スタック
- Vite
- JavaScript (ES Modules)
- CryptoJS

## 使い方
1. リポジトリをクローン
	```sh
	git clone https://github.com/tanjo/plaintext-crypto.git
	cd plaintext-crypto
	```
2. 依存パッケージをインストール
	```sh
	npm install
	```
3. 開発サーバー起動
	```sh
	npm run dev
	```

## OpenSSL互換について
本ツールは以下のコマンドと互換性があります。

- 暗号化:  
  `echo -n "平文" | openssl enc -aes-256-cbc -e -k "パスワード" -pbkdf2 | base64`
- 復号:  
  `echo "暗号文" | base64 --decode | openssl enc -aes-256-cbc -d -k "パスワード" -pbkdf2`

