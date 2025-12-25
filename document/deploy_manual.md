# GitHub Pages デプロイマニュアル

本プロジェクト「Typing Stories」は、静的なHTML/CSS/JavaScriptで構成されているため、GitHub Pagesを利用して簡単に無料で公開（デプロイ）することができます。

## 前提条件
- GitHubアカウントを持っていること。
- Gitがインストールされていること。

## 手順

### 1. リポジトリの作成
1.  [GitHub](https://github.com/) にログインし、右上の「+」アイコンから **New repository** を選択します。
2.  **Repository name** に任意の名前（例: `typing-stories`）を入力します。
3.  **Public**（公開）を選択します（PrivateでもProプランならPages公開可能です）。
4.  **Create repository** をクリックします。

### 2. ローカルプロジェクトのアップロード
ターミナル（コマンドプロンプトやPowerShell）でプロジェクトのフォルダを開き、以下のコマンドを順に実行します。

```bash
# Gitの初期化（まだ行っていない場合）
git init

# 全ファイルをステージング
git add .

# コミット
git commit -m "First commit: Typing Stories release"

# ブランチ名をmainに変更（推奨）
git branch -M main

# リリモートリポジトリの登録（URLは作成したリポジトリのものに置き換えてください）
git remote add origin https://github.com/YourUsername/typing-stories.git

# GitHubへプッシュ
git push -u origin main
```

### 3. GitHub Pagesの設定
1.  GitHubのリポジトリページを開きます。
2.  上部のタブから **Settings** をクリックします。
3.  左側のサイドバーメニューから **Pages** をクリックします。
4.  **Build and deployment** セクションの **Source** が「Deploy from a branch」になっていることを確認します。
5.  **Branch** の設定で、`main` ブランチを選択し、フォルダは `/(root)` のまま **Save** をクリックします。

### 4. 公開の確認
数分待つと、ページ上部に以下のようなメッセージが表示されます。

> Your site is live at `https://YourUsername.github.io/typing-stories/`

表示されたURLをクリックして、ゲームが正常に動作することを確認してください。

## 更新方法
ゲームの内容を修正・更新したい場合は、ファイルを変更した後、以下のコマンドを実行するだけで自動的に反映されます。

```bash
git add .
git commit -m "Update game content"
git push origin main
```
反映には数分かかる場合があります。
