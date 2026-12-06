import { NyraChat } from "../../components/NyraChat";

export default function NyraPage() {
  return (
    <div className="pt-6">
      <div className="card overflow-hidden">
        <NyraChat />
      </div>
      {/* The disclaimer lives inside the chat card, right under the
        composer (ChatGPT-style), and hides while typing — it used to sit
        here in the page flow, cluttering the gap between the input and
        the bottom nav when the keyboard opened. */}
    </div>
  );
}
