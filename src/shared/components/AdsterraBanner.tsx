import React, { useEffect, useState } from 'react';

const accepted = () => {
  try { return localStorage.getItem('karibu_consent_v2') === 'granted'; } catch { return false; }
};

const AdsterraBanner: React.FC = () => {
  const [ok, setOk] = useState(accepted);
  const [wide] = useState(() => window.matchMedia('(min-width: 768px)').matches);

  useEffect(() => {
    const check = () => setTimeout(() => setOk(accepted()), 0);
    document.addEventListener('click', check, true);
    return () => document.removeEventListener('click', check, true);
  }, []);

  if (!ok) return null;

  const ad = wide
    ? { key: '53df0c5b536cd59704b483baf66d9b1b', width: 728, height: 90 }
    : { key: '9773037cbff663a8b53a7330b14964d1', width: 320, height: 50 };

  const html = `<body style="margin:0">
<script>atOptions={key:'${ad.key}',format:'iframe',height:${ad.height},width:${ad.width},params:{}};<\/script>
<script data-cfasync="false" src="https://bauval.org/22/${ad.key}"><\/script>
</body>`;

  return (
    <aside aria-label="Advertisement" className="flex flex-col items-center py-3">
      <small className="text-[10px] text-ink-400">Advertisement</small>
      <iframe title="Advertisement" srcDoc={html} width={ad.width} height={ad.height} scrolling="no" style={{ border: 0 }} />
    </aside>
  );
};

export default AdsterraBanner;