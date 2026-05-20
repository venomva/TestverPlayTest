const express = require('express');
const router = express.Router();

const dict = {
  en: { hello: 'Hello', welcome: 'Welcome to TestverQA Playground.', cta: 'Get started', date: 'Today', items: 'items' },
  es: { hello: 'Hola',  welcome: 'Bienvenido a TestverQA Playground.', cta: 'Comenzar', date: 'Hoy', items: 'artículos' },
  ja: { hello: 'こんにちは', welcome: 'TestverQAプレイグラウンドへようこそ。', cta: '始めましょう', date: '今日', items: 'アイテム' },
  ar: { hello: 'مرحبا', welcome: 'مرحبا بكم في ملعب TestverQA.', cta: 'ابدأ', date: 'اليوم', items: 'عناصر' }
};

router.get('/', (req, res) => {
  const lang = req.query.lang || 'en';
  res.renderPage('modules/i18n', { title: 'i18n & RTL', page: 'i18n', lang, t: dict[lang] || dict.en, isRtl: lang === 'ar' });
});

module.exports = router;
