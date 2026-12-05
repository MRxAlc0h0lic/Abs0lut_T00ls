const Setting = require('../models/settingModel');

const SOCIAL_KEY = 'social_links';

const normalizeLinks = (input) => {
    const data = input || {};
    return {
        facebook: data.facebook ? String(data.facebook).trim() : '',
        instagram: data.instagram ? String(data.instagram).trim() : '',
        twitter: data.twitter ? String(data.twitter).trim() : ''
    };
};

exports.getSocialLinks = async (req, res) => {
    try {
        const row = await Setting.get(SOCIAL_KEY);
        if (!row || !row.value) return res.json(normalizeLinks({}));
        let parsed = {};
        try {
            parsed = JSON.parse(row.value);
        } catch (err) {
            parsed = {};
        }
        res.json(normalizeLinks(parsed));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.updateSocialLinks = async (req, res) => {
    try {
        const links = normalizeLinks(req.body);
        await Setting.set(SOCIAL_KEY, JSON.stringify(links));
        res.json({ success: true, links });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
