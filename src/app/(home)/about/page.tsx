import Link from "next/link";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-3xl font-bold">About</h1>

      <div className="space-y-6 text-muted-foreground">
        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            Hand Review Noteとは
          </h2>
          <p>
            Hand Review Noteは、No-Limit
            Hold&apos;em（NLHE）のハンドレビューを投稿・共有できるサービスです。
            自分のプレイを振り返り、他のプレイヤーと学びを共有することで、ポーカースキルの向上を目指します。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            主な機能
          </h2>
          <ul className="list-inside list-disc space-y-2">
            <li>ハンドヒストリーの記録と可視化</li>
            <li>ストリートごとのアクション分析</li>
            <li>レビューノートの作成と共有</li>
            <li>他のプレイヤーのハンドレビューの閲覧</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            お問い合わせ
          </h2>
          <p>ご意見・ご要望がございましたら、お気軽にお問い合わせください。</p>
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
