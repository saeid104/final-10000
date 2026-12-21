import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { recoverInterruptedRestore } from './utils/backupStorage';

let recoveryError = false;
try {
  recoverInterruptedRestore(localStorage);
} catch (error) {
  console.error('Could not recover interrupted restore:', error);
  recoveryError = true;
}

createRoot(document.getElementById('root')!).render(recoveryError ? (
  <main dir="rtl" style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
    <h1>بازیابی اطلاعات ناتمام مانده است</h1>
    <p>فضای ذخیره‌سازی دستگاه را بررسی کنید و برنامه را دوباره باز کنید. اطلاعات بازیابی برای تلاش مجدد حفظ شده است.</p>
    <button onClick={() => window.location.reload()}>تلاش مجدد</button>
  </main>
) : (
  <StrictMode>
    <App />
  </StrictMode>
));
