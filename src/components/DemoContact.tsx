import { useState } from 'react';

type DemoContactProps = {
  label: string;
  note: string;
  variant?: 'ghost' | 'primary';
};

/**
 * Shop-voice contact button for the demo. It deliberately sends nothing and has no real
 * handle: pressing it only reveals a note that this is where a LINE Official Account or a
 * smart assistant would connect.
 */
export default function DemoContact({ label, note, variant = 'ghost' }: DemoContactProps) {
  const [shown, setShown] = useState(false);
  return (
    <div className="demo-contact">
      <button
        type="button"
        className={`btn btn-${variant} btn-full`}
        aria-expanded={shown}
        onClick={() => setShown(true)}
      >
        {label}
      </button>
      {shown && (
        <p className="demo-contact-note" role="status">
          {note}
        </p>
      )}
    </div>
  );
}
