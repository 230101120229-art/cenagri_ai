import { useNavigate } from 'react-router-dom';

const AIAssistantWidget = () => {
  const navigate = useNavigate();

  return (
    <button
      type="button"
      data-no-translate="true"
      aria-label="Open AI assistant"
      onClick={() => navigate('/farming-advisor')}
      className="fixed bottom-4 right-4 z-[70] rounded-full border border-[#8adfc7]/60 bg-gradient-to-r from-[#0f5f55] to-[#1f7d6c] px-4 py-3 text-sm font-bold text-[#ecfff8] shadow-[0_10px_24px_rgba(10,92,80,0.35)] transition hover:scale-[1.02] hover:brightness-110 sm:bottom-5 sm:right-5"
    >
      AI Sahayak
    </button>
  );
};

export default AIAssistantWidget;
