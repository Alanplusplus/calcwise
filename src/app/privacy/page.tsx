import type { Metadata } from "next";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `${site.name} privacy policy. Learn how we protect your data and respect your privacy.`,
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-ink-900">Privacy Policy</h1>
      <p className="mt-2 text-sm text-ink-500">Last updated: December 2026</p>

      <div className="prose mt-8">
        <p>
          At CalcWise ("we," "us," or "our"), we
          are committed to protecting your privacy. This policy explains what
          information we collect, how we use it, and your rights regarding your
          data.
        </p>

        <h2>Information We Collect</h2>

        <h3>Calculator Data</h3>
        <p>
          All calculations are performed entirely in your web browser using
          JavaScript. <strong>We do not collect, store, or have access to the
          numbers you enter into our calculators, except when you choose to use
          the optional AI analysis described below.</strong> Without that click,
          your financial data never leaves your device.
        </p>

        <h3>Optional AI Analysis (Beta)</h3>
        <p>
          Each calculator page has an optional AI analysis button. Nothing is
          sent until you click it. When you do, your browser sends the
          calculator's name, the labels and values of the inputs, and the
          results shown on screen to our server, which passes them with a set of
          dated reference figures to Google's Gemini API to write a short
          summary. You can see exactly what will be sent by opening "See exactly
          what would be sent" under the button.
        </p>
        <p>
          We do not save these requests or the text that comes back, and there
          are no accounts or profiles to attach them to. Our logs record only
          technical details such as the calculator name, the size of the request,
          and how long it took. To limit abuse and cost, our servers keep a
          short-lived in-memory count of requests per IP address and may briefly
          remember an answer for identical numbers; neither is written to a
          database. Google processes the request under its Gemini API terms.
          Please do not type names, account numbers, or other personally
          identifying information into calculator fields.
        </p>

        <h3>Automatically Collected Information</h3>
        <p>When you visit our website, we may automatically collect:</p>
        <ul>
          <li>IP address (anonymized)</li>
          <li>Browser type and version</li>
          <li>Operating system</li>
          <li>Referring URL</li>
          <li>Pages visited and time spent</li>
          <li>Device type (mobile, desktop, tablet)</li>
        </ul>
        <p>
          This information is collected through standard web server logs and
          analytics tools to help us understand how people use our site and
          improve the experience.
        </p>

        <h2>Cookies and Tracking</h2>

        <h3>Essential Cookies</h3>
        <p>
          We may use essential cookies required for the website to function
          properly (e.g., remembering your preferences). These do not track you
          across other websites.
        </p>

        <h3>Analytics</h3>
        <p>
          We use Google Analytics 4, loaded through Google Tag Manager, to
          understand traffic patterns and popular content. Google Analytics sets
          cookies (such as _ga) that distinguish visitors and sessions, and
          reports page views, approximate location, device type, and how you
          arrived at the site. We also use Vercel Web Analytics, which is
          cookieless. None of these tools receive the numbers you enter into a
          calculator. You can opt out of Google Analytics with the{" "}
          <a
            href="https://tools.google.com/dlpage/gaoptout"
            rel="noopener noreferrer"
            target="_blank"
          >
            Google Analytics opt-out browser add-on
          </a>
          , by blocking cookies in your browser settings, or by using a content
          blocker. The calculators work the same either way.
        </p>

        <h2>How We Use Information</h2>
        <p>We use collected information to:</p>
        <ul>
          <li>Maintain and improve website performance</li>
          <li>Understand which calculators and content are most useful</li>
          <li>Respond to inquiries sent via our contact page</li>
          <li>Comply with legal obligations</li>
        </ul>

        <h2>Third-Party Services</h2>
        <p>We may use the following third-party services:</p>
        <ul>
          <li><strong>Vercel:</strong> website hosting, content delivery, and cookieless Web Analytics</li>
          <li><strong>Google Tag Manager and Google Analytics 4:</strong> traffic measurement</li>
          <li><strong>Google Gemini API:</strong> writes the optional AI analysis from the numbers you choose to send</li>
        </ul>
        <p>
          Each of these services has its own privacy policy governing the data
          they collect.
        </p>

        <h2>Data Retention</h2>
        <p>
          Server logs are retained for up to 30 days and then deleted.
          Analytics data is kept for the retention period configured in our
          Google Analytics and Vercel accounts. We do not maintain individual
          user profiles or long-term personal data stores.
        </p>

        <h2>Your Rights</h2>
        <p>You have the right to:</p>
        <ul>
          <li>Access any personal data we hold about you</li>
          <li>Request deletion of your data</li>
          <li>Use our calculators without providing any personal information</li>
        </ul>

        <h2>Children's Privacy</h2>
        <p>
          Our website is not directed at children under 13. We do not knowingly
          collect personal information from children.
        </p>

        <h2>Changes to This Policy</h2>
        <p>
          We may update this privacy policy from time to time. Changes will be
          posted on this page with an updated revision date.
        </p>

        <h2>Contact</h2>
        <p>
          For privacy-related questions or requests, please contact us at{" "}
          <a href="mailto:hello@calcwise.tools">hello@calcwise.tools</a>.
        </p>
      </div>
    </div>
  );
}
