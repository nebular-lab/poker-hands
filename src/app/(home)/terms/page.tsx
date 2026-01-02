import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="mb-8 text-3xl font-bold">利用規約</h1>

      <div className="space-y-8 text-muted-foreground">
        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            第1条（適用）
          </h2>
          <p>
            本規約は、Hand Review
            Note（以下「本サービス」）の利用に関する条件を定めるものです。
            ユーザーは本規約に同意した上で本サービスを利用するものとします。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            第2条（利用登録）
          </h2>
          <p>
            本サービスの利用を希望する方は、Googleアカウントを使用して登録を行うものとします。
            登録時にはユーザーIDと表示名を設定していただきます。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            第3条（禁止事項）
          </h2>
          <p className="mb-2">
            ユーザーは、本サービスの利用にあたり、以下の行為を行ってはなりません。
          </p>
          <ul className="list-inside list-disc space-y-1">
            <li>法令または公序良俗に違反する行為</li>
            <li>他のユーザーまたは第三者の権利を侵害する行為</li>
            <li>本サービスの運営を妨害する行為</li>
            <li>不正アクセスまたはそれを試みる行為</li>
            <li>その他、運営者が不適切と判断する行為</li>
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            第4条（コンテンツの権利）
          </h2>
          <p>
            ユーザーが投稿したハンドレビューおよびコメントの著作権はユーザーに帰属します。
            ただし、本サービス上での表示・共有に必要な範囲で、運営者はこれらのコンテンツを利用できるものとします。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            第5条（免責事項）
          </h2>
          <p>
            運営者は、本サービスの内容の正確性、完全性、有用性等について保証いたしません。
            本サービスの利用により生じた損害について、運営者は一切の責任を負いません。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            第6条（サービスの変更・終了）
          </h2>
          <p>
            運営者は、事前の通知なく本サービスの内容を変更、または提供を終了することができます。
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-xl font-semibold text-foreground">
            第7条（規約の変更）
          </h2>
          <p>
            運営者は、必要に応じて本規約を変更することができます。
            変更後の規約は、本サービス上に掲載した時点で効力を生じるものとします。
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
