import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Message } from '../types';
import { sendMessageStream } from '../services/geminiService';
import { SendIcon } from './icons/SendIcon';
import { BotIcon } from './icons/BotIcon';
import { UserIcon } from './icons/UserIcon';

const initialMessage: Message = {
    id: 'initial-message',
    role: 'model',
    text: "I'm Rose, an AI assistant. I'm here to provide information about the company and answer any of your questions.",
};

export const Chatbot: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([initialMessage]);
    const [userInput, setUserInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const chatContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = useCallback(async () => {
        const trimmedInput = userInput.trim();
        if (!trimmedInput || isLoading) return;

        const userMessage: Message = {
            id: `user-${Date.now()}`,
            role: 'user',
            text: trimmedInput,
        };

        const modelMessagePlaceholder: Message = {
            id: `model-${Date.now()}`,
            role: 'model',
            text: '',
        };

        setMessages(prev => [...prev, userMessage, modelMessagePlaceholder]);
        setUserInput('');
        setIsLoading(true);

        try {
            const stream = await sendMessageStream(trimmedInput);
            let fullResponse = '';
            for await (const chunk of stream) {
                fullResponse += chunk.text;
                setMessages(prev =>
                    prev.map(msg =>
                        msg.id === modelMessagePlaceholder.id ? { ...msg, text: fullResponse } : msg
                    )
                );
            }
        } catch (error) {
            console.error(error);
            setMessages(prev =>
                prev.map(msg =>
                    msg.id === modelMessagePlaceholder.id
                        ? { ...msg, text: 'Sorry, I encountered an error. Please try again.' }
                        : msg
                )
            );
        } finally {
            setIsLoading(false);
        }
    }, [userInput, isLoading]);

    const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };
    
    const handleTextAreaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setUserInput(e.target.value);
        e.target.style.height = 'auto';
        e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`; // Max height ~8rem
    };

    return (
        <div className="flex flex-col h-full max-h-[75vh] md:max-h-[calc(100vh-8rem)]">
            <div className="flex items-start mb-6">
                <img src="https://picsum.photos/id/338/200" alt="Rose avatar" className="w-20 h-20 rounded-full object-cover ring-4 ring-offset-2 ring-orange-400" />
                <div className="ml-4">
                    <h1 className="text-3xl font-bold text-slate-800">Hi, I'm Rose</h1>
                    <p className="text-slate-500 mt-1">AI Chat Assistant</p>
                </div>
            </div>
            
            <div ref={chatContainerRef} className="flex-grow overflow-y-auto pr-4 space-y-6 no-scrollbar">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex items-end gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                       {msg.role === 'model' && (
                           <div className="w-8 h-8 flex-shrink-0 bg-slate-200 rounded-full flex items-center justify-center">
                               <BotIcon className="w-5 h-5 text-slate-600" />
                           </div>
                       )}
                        <div className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-3 rounded-2xl ${msg.role === 'user' ? 'bg-orange-600 text-white rounded-br-none' : 'bg-slate-200 text-slate-800 rounded-bl-none'}`}>
                           <p className="whitespace-pre-wrap">{msg.text || <span className="inline-block w-2 h-5 bg-slate-500 animate-pulse rounded-full"></span>}</p>
                        </div>
                        {msg.role === 'user' && (
                           <div className="w-8 h-8 flex-shrink-0 bg-orange-600 rounded-full flex items-center justify-center">
                               <UserIcon className="w-5 h-5 text-white" />
                           </div>
                       )}
                    </div>
                ))}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200">
                <div className="relative">
                    <textarea
                        value={userInput}
                        onChange={handleTextAreaInput}
                        onKeyPress={handleKeyPress}
                        placeholder="Just type...."
                        rows={1}
                        className="w-full pl-4 pr-12 py-3 bg-slate-100 text-slate-900 rounded-xl border border-transparent focus:outline-none focus:ring-2 focus:ring-orange-500 resize-none transition-all duration-200"
                        disabled={isLoading}
                    />
                    <button
                        onClick={handleSendMessage}
                        disabled={isLoading || !userInput.trim()}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-orange-300 disabled:cursor-not-allowed transition-colors"
                        aria-label="Send message"
                    >
                        <SendIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
        </div>
    );
};