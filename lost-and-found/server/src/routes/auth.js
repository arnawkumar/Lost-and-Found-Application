import express from 'express';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { uploadImage } from '../config/cloudinary.js';

const router = express.Router();

function getGoogleClient(clientId) {
  return new OAuth2Client(clientId);
}

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      profileImage: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(name.trim())}&backgroundColor=4f46e5`,
    });

    const token = signToken(user);
    res.status(201).json({ token, user: user.toSelfJSON() });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    if (user.isBlocked) {
      return res.status(403).json({ message: 'Your account has been suspended.' });
    }
    if (!user.passwordHash) {
      return res.status(400).json({
        message: 'This account uses Google Sign-In. Please continue with Google.',
      });
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({ token, user: user.toSelfJSON() });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/google
router.post('/google', async (req, res, next) => {
  try {
    const { credential, accessToken } = req.body;
    let googleProfile = null;

    if (credential) {
      const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
      if (!clientId || clientId.startsWith('your_')) {
        return res.status(503).json({
          message: 'Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in the Render environment.',
        });
      }
      let ticket;
      try {
        ticket = await getGoogleClient(clientId).verifyIdToken({
          idToken: credential,
          audience: clientId,
        });
      } catch (err) {
        if (/audience|recipient|invalid token|invalid jwt/i.test(err.message || '')) {
          return res.status(401).json({
            message: 'Google credential verification failed. Ensure VITE_GOOGLE_CLIENT_ID on Vercel matches GOOGLE_CLIENT_ID on Render.',
          });
        }
        return next(err);
      }
      const payload = ticket.getPayload();
      googleProfile = {
        googleId: payload.sub,
        email: payload.email,
        name: payload.name || payload.email?.split('@')[0],
        picture: payload.picture || '',
      };
    } else if (accessToken) {
      const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        return res.status(401).json({ message: 'Invalid Google access token.' });
      }
      const data = await response.json();
      googleProfile = {
        googleId: data.sub,
        email: data.email,
        name: data.name || data.email?.split('@')[0],
        picture: data.picture || '',
      };
    } else {
      return res.status(400).json({ message: 'Google credential or access token is required.' });
    }

    if (!googleProfile?.email) {
      return res.status(400).json({ message: 'Could not retrieve email from Google account.' });
    }

    const normalizedEmail = googleProfile.email.toLowerCase().trim();
    let user = await User.findOne({
      $or: [{ googleId: googleProfile.googleId }, { email: normalizedEmail }],
    });

    if (user) {
      if (user.isBlocked) {
        return res.status(403).json({ message: 'Your account has been suspended.' });
      }
      let updated = false;
      if (!user.googleId) {
        user.googleId = googleProfile.googleId;
        updated = true;
      }
      if (!user.profileImage && googleProfile.picture) {
        user.profileImage = googleProfile.picture;
        updated = true;
      }
      if (updated) await user.save();
    } else {
      user = await User.create({
        googleId: googleProfile.googleId,
        name: googleProfile.name,
        email: normalizedEmail,
        profileImage: googleProfile.picture,
      });
    }

    const token = signToken(user);
    res.json({ token, user: user.toSelfJSON() });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user.toSelfJSON() });
});

// PUT /api/auth/profile
router.put('/profile', protect, uploadSingleImage, async (req, res, next) => {
  try {
    const { name, bio, defaultContactPreference, profileImage } = req.body;
    const user = req.user;

    if (name !== undefined) {
      if (name.trim().length < 2) {
        return res.status(400).json({ message: 'Name must be at least 2 characters.' });
      }
      user.name = name.trim();
    }
    if (bio !== undefined) user.bio = bio.trim().slice(0, 300);
    if (defaultContactPreference !== undefined) {
      user.defaultContactPreference = defaultContactPreference;
    }

    if (req.file) {
      const uploaded = await uploadImage(req.file, 'lost-and-found/avatars');
      user.profileImage = uploaded.url;
    } else if (profileImage !== undefined && profileImage.trim()) {
      user.profileImage = profileImage.trim();
    }

    await user.save();
    res.json({ user: user.toSelfJSON(), message: 'Profile updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/password
router.put('/password', protect, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }

    const user = await User.findById(req.user._id).select('+passwordHash');
    if (user.passwordHash) {
      if (!currentPassword) {
        return res.status(400).json({ message: 'Current password is required.' });
      }
      const matches = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!matches) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

export default router;
