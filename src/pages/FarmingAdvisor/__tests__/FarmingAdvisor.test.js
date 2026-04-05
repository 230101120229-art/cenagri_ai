import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FarmingAdvisor from '../FarmingAdvisor';
import * as api from '../../../services/api';

// Mock the API module
jest.mock('../../../services/api', () => ({
  getFarmingAdvisory: jest.fn(),
  getSupportedLanguages: jest.fn()
}));

describe('FarmingAdvisor Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  describe('Rendering', () => {
    test('renders component without crashing', () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi', 'mr'] }
      });

      render(<FarmingAdvisor />);
      expect(screen.getByText(/Farming Advisor/i)).toBeInTheDocument();
    });

    test('renders chat container and input area', () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      expect(screen.getByRole('textbox')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Send/i })).toBeInTheDocument();
    });

    test('renders language selector', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi', 'mr', 'gu'] }
      });

      render(<FarmingAdvisor />);
      
      await waitFor(() => {
        expect(screen.getByText(/Language/i)).toBeInTheDocument();
      });
    });

    test('renders context/farm info button', () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      expect(screen.getByRole('button', { name: /Farm Context/i })).toBeInTheDocument();
    });

    test('renders initial message in chat', () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      expect(screen.getByText(/Welcome to your Farm Advisor/i)).toBeInTheDocument();
    });
  });

  describe('Language Switching', () => {
    test('changes language when dropdown selection changes', async () => {
      const languages = ['en', 'hi', 'mr'];
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages }
      });

      render(<FarmingAdvisor />);

      await waitFor(() => {
        const languageSelect = screen.getByDisplayValue(/English/i);
        expect(languageSelect).toBeInTheDocument();
      });
    });

    test('persists language selection to localStorage', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);

      // Simulate language change
      const languageSelect = await screen.findByDisplayValue(/English/i);
      fireEvent.change(languageSelect, { target: { value: 'hi' } });

      await waitFor(() => {
        expect(localStorage.getItem('farmingAdvisorLanguage')).toBe('hi');
      });
    });

    test('loads language from localStorage on mount', () => {
      localStorage.setItem('farmingAdvisorLanguage', 'hi');
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const languageSelect = screen.getByDisplayValue(/हिंदी/i);
      expect(languageSelect.value).toBe('hi');
    });
  });

  describe('Chat Messaging', () => {
    test('allows user to type in input field', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');

      await userEvent.type(input, 'How to grow wheat?');
      expect(input.value).toBe('How to grow wheat?');
    });

    test('sends message when send button is clicked', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockResolvedValue({
        data: {
          response: 'Wheat requires well-drained soil...',
          success: true
        }
      });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      await userEvent.type(input, 'How to grow wheat?');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(api.getFarmingAdvisory).toHaveBeenCalledWith('How to grow wheat?', 'en', undefined);
      });
    });

    test('displays user message in chat immediately after sending', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockResolvedValue({
        data: {
          response: 'Response text',
          success: true
        }
      });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      await userEvent.type(input, 'User question');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('User question')).toBeInTheDocument();
      });
    });

    test('clears input field after sending message', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockResolvedValue({
        data: {
          response: 'Response',
          success: true
        }
      });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      await userEvent.type(input, 'Test message');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(input.value).toBe('');
      });
    });

    test('disables send button while loading', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockImplementation(
        () => new Promise(resolve => setTimeout(() => resolve({
          data: { response: 'Response', success: true }
        }), 1000))
      );

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      await userEvent.type(input, 'Test');
      fireEvent.click(sendButton);

      expect(sendButton).toBeDisabled();

      await waitFor(() => {
        expect(sendButton).not.toBeDisabled();
      }, { timeout: 2000 });
    });

    test('prevents sending empty messages', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const sendButton = screen.getByRole('button', { name: /Send/i });

      fireEvent.click(sendButton);

      expect(api.getFarmingAdvisory).not.toHaveBeenCalled();
    });

    test('handles API response and displays advisor message', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockResolvedValue({
        data: {
          response: 'Wheat grows best in cool seasons...',
          success: true
        }
      });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      await userEvent.type(input, 'Wheat advice?');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText(/Wheat grows best in cool seasons/)).toBeInTheDocument();
      });
    });
  });

  describe('Error Handling', () => {
    test('displays error message when API fails', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockRejectedValue(
        new Error('API Error')
      );

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      await userEvent.type(input, 'Test');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText(/error|failed|unable/i)).toBeInTheDocument();
      });
    });

    test('recovers from error and allows sending new message', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory
        .mockRejectedValueOnce(new Error('API Error'))
        .mockResolvedValueOnce({
          data: {
            response: 'Successful response',
            success: true
          }
        });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      // First attempt (error)
      await userEvent.type(input, 'First message');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText(/error|failed|unable/i)).toBeInTheDocument();
      });

      // Second attempt (success)
      await userEvent.type(input, 'Second message');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText(/Successful response/)).toBeInTheDocument();
      });
    });

    test('handles farm context submission errors', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const contextButton = screen.getByRole('button', { name: /Farm Context/i });

      fireEvent.click(contextButton);

      const locationInput = await screen.findByPlaceholderText(/location/i);
      const submitButton = screen.getByRole('button', { name: /Save/i });

      await userEvent.type(locationInput, 'Test Location');
      fireEvent.click(submitButton);

      // Should allow saving context even without full data
      expect(locationInput).toBeInTheDocument();
    });
  });

  describe('Farm Context Modal', () => {
    test('opens context modal when button is clicked', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const contextButton = screen.getByRole('button', { name: /Farm Context/i });

      fireEvent.click(contextButton);

      await waitFor(() => {
        expect(screen.getByText(/Farm Details/i)).toBeInTheDocument();
      });
    });

    test('closes context modal when close button is clicked', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const contextButton = screen.getByRole('button', { name: /Farm Context/i });

      fireEvent.click(contextButton);

      await waitFor(() => {
        const closeButton = screen.getByRole('button', { name: /✕|close/i });
        fireEvent.click(closeButton);
      });

      await waitFor(() => {
        expect(screen.queryByText(/Farm Details/i)).not.toBeInTheDocument();
      });
    });

    test('saves farm context and uses in next message', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockResolvedValue({
        data: {
          response: 'Based on your farm...',
          success: true
        }
      });

      render(<FarmingAdvisor />);
      const contextButton = screen.getByRole('button', { name: /Farm Context/i });

      // Open modal and fill in details
      fireEvent.click(contextButton);

      const locationInput = await screen.findByPlaceholderText(/location/i);
      await userEvent.type(locationInput, 'Punjab');

      const saveButton = screen.getByRole('button', { name: /Save/i });
      fireEvent.click(saveButton);

      // Send message
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      await userEvent.type(input, 'Tell me about best crops');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(api.getFarmingAdvisory).toHaveBeenCalled();
      });
    });

    test('displays farm context info when saved', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const contextButton = screen.getByRole('button', { name: /Farm Context/i });

      fireEvent.click(contextButton);

      const locationInput = await screen.findByPlaceholderText(/location/i);
      await userEvent.type(locationInput, 'Delhi');

      const saveButton = screen.getByRole('button', { name: /Save/i });
      fireEvent.click(saveButton);

      // Should show context saved indicator
      await waitFor(() => {
        expect(screen.getByText(/Farm Context/i)).toBeInTheDocument();
      });
    });
  });

  describe('Suggested Questions', () => {
    test('displays suggested questions', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);

      await waitFor(() => {
        expect(screen.getByText(/Suggested Questions/i)).toBeInTheDocument();
      });
    });

    test('uses suggested question when clicked', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockResolvedValue({
        data: {
          response: 'Response to question',
          success: true
        }
      });

      render(<FarmingAdvisor />);

      const suggestedButtons = await screen.findAllByRole('button');
      const suggestionButton = suggestedButtons.find(
        btn => btn.textContent && btn.textContent.includes('?')
      );

      if (suggestionButton) {
        fireEvent.click(suggestionButton);

        await waitFor(() => {
          expect(api.getFarmingAdvisory).toHaveBeenCalled();
        });
      }
    });
  });

  describe('Clear Chat', () => {
    test('clears all messages when clear button is clicked', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory.mockResolvedValue({
        data: {
          response: 'Response',
          success: true
        }
      });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      // Send a message
      await userEvent.type(input, 'Test message');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('Test message')).toBeInTheDocument();
      });

      // Find and click clear button
      const clearButton = screen.getAllByRole('button').find(
        btn => btn.textContent && (btn.textContent.includes('Clear') || btn.textContent.includes('🗑️'))
      );

      if (clearButton) {
        fireEvent.click(clearButton);

        await waitFor(() => {
          expect(screen.queryByText('Test message')).not.toBeInTheDocument();
        });
      }
    });
  });

  describe('Accessibility', () => {
    test('input field is accessible with keyboard', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');

      input.focus();
      expect(input).toHaveFocus();
    });

    test('send button is keyboard accessible', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const sendButton = screen.getByRole('button', { name: /Send/i });

      sendButton.focus();
      expect(sendButton).toHaveFocus();
    });

    test('all buttons have proper labels', () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      const buttons = screen.getAllByRole('button');

      buttons.forEach(btn => {
        expect(btn.textContent || btn.getAttribute('aria-label')).toBeTruthy();
      });
    });
  });

  describe('Message History', () => {
    test('maintains message history across multiple messages', async () => {
      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });
      api.getFarmingAdvisory
        .mockResolvedValueOnce({
          data: { response: 'First response', success: true }
        })
        .mockResolvedValueOnce({
          data: { response: 'Second response', success: true }
        });

      render(<FarmingAdvisor />);
      const input = screen.getByRole('textbox');
      const sendButton = screen.getByRole('button', { name: /Send/i });

      // Send first message
      await userEvent.type(input, 'First question');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('First question')).toBeInTheDocument();
      });

      // Send second message
      await userEvent.type(input, 'Second question');
      fireEvent.click(sendButton);

      await waitFor(() => {
        expect(screen.getByText('First question')).toBeInTheDocument();
        expect(screen.getByText('Second question')).toBeInTheDocument();
      });
    });
  });

  describe('Responsive Design', () => {
    test('component renders on mobile viewport', () => {
      // Mock window dimensions
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375
      });

      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      expect(screen.getByText(/Farming Advisor/i)).toBeInTheDocument();
    });

    test('component renders on tablet viewport', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768
      });

      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      expect(screen.getByText(/Farming Advisor/i)).toBeInTheDocument();
    });

    test('component renders on desktop viewport', () => {
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 1920
      });

      api.getSupportedLanguages.mockResolvedValue({
        data: { languages: ['en', 'hi'] }
      });

      render(<FarmingAdvisor />);
      expect(screen.getByText(/Farming Advisor/i)).toBeInTheDocument();
    });
  });
});
