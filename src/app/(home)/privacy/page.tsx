import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-3xl font-bold">プライバシーポリシー</h1>

      <div className="space-y-8 text-muted-foreground">
        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            1. 収集する情報
          </h2>
          <p className="mb-2">本サービスでは、以下の情報を収集します。</p>
          <ul className="list-inside list-disc space-y-1">
            <li>
              Googleアカウント情報（メールアドレス、表示名、プロフィール画像）
            </li>
            <li>ユーザーが設定したユーザーIDと表示名</li>
            <li>投稿されたハンドレビューおよびコメント</li>
            <li>サービス利用に関するログ情報</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            2. 情報の利用目的
          </h2>
          <p className="mb-2">収集した情報は、以下の目的で利用します。</p>
          <ul className="list-inside list-disc space-y-1">
            <li>本サービスの提供および運営</li>
            <li>ユーザー認証およびアカウント管理</li>
            <li>サービスの改善および新機能の開発</li>
            <li>お問い合わせへの対応</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            3. 情報の第三者提供
          </h2>
          <p>
            ユーザーの個人情報は、法令に基づく場合を除き、ユーザーの同意なく第三者に提供することはありません。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            4. 情報の管理
          </h2>
          <p>
            ユーザーの個人情報は、適切なセキュリティ対策を講じて管理します。
            データはSupabase（クラウドサービス）上に安全に保管されます。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            5. Cookieの使用
          </h2>
          <p>
            本サービスでは、認証情報の管理のためにCookieを使用します。
            ブラウザの設定でCookieを無効にした場合、本サービスの一部機能が利用できなくなる場合があります。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            6. データの削除
          </h2>
          <p>
            ユーザーはアカウント設定からいつでもアカウントを削除できます。
            アカウント削除時には、関連するすべてのデータが削除されます。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            7. ポリシーの変更
          </h2>
          <p>
            本ポリシーは、必要に応じて変更されることがあります。
            変更があった場合は、本サービス上でお知らせします。
          </p>
        </section>
      </div>

      <div className="mt-12">
        <Link href="/home" className="text-primary hover:underline">
          ホームに戻る
        </Link>
      </div>
    </div>
  );
}
