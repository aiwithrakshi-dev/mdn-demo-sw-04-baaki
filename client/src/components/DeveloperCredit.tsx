/* Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984 */
import { developerCredit } from "@/lib/developer-credit";

export default function DeveloperCredit() {
  return (
    <footer className="developer-credit" aria-label="Developer credit">
      <div className="developer-credit__inner">
        <p className="developer-credit__copy">
          <span>Design and developed by</span>{" "}
          <a
            className="developer-credit__link developer-credit__link--website"
            href={developerCredit.websiteUrl}
            target="_blank"
            rel="noreferrer"
          >
            {developerCredit.websiteLabel}
          </a>
        </p>
        <span className="developer-credit__watermark">
          {developerCredit.name}
        </span>
        <a
          className="developer-credit__link developer-credit__link--whatsapp"
          href={developerCredit.whatsappUrl}
          target="_blank"
          rel="noreferrer"
        >
          <span>Contact us on WhatsApp</span>
          <span>{developerCredit.whatsappLabel}</span>
        </a>
      </div>
    </footer>
  );
}
