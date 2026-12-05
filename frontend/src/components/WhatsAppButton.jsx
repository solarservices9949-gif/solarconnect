import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function WhatsAppButton() {
  const number = import.meta.env.VITE_WHATSAPP_NUMBER || '919876543210';
  const text = encodeURIComponent(
    'Hello SolarConnect! I would like assistance with rooftop solar registration and installation.'
  );

  return (
    <a
      href={`https://wa.me/${number}?text=${text}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-solar-green px-4 py-3 text-sm font-bold text-white shadow-xl shadow-green-900/25 transition-all hover:scale-105 hover:bg-solar-greenDark"
    >
      <MessageCircle className="h-5 w-5" />
      <span className="hidden sm:inline">WhatsApp Support</span>
    </a>
  );
}
