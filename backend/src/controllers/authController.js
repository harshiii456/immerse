import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Circle from '../models/Circle.js';
import UserCircle from '../models/UserCircle.js';
import { findUniversityByDomain } from '../services/universityVerification.js';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'super_secret_jwt_key', {
    expiresIn: '30d',
  });
};

export const googleLogin = async (req, res) => {
  const { tokenId } = req.body;
  if (!tokenId) return res.status(400).json({ message: 'Token is required' });

  try {
    let email, name, picture;

    // Primary: verify with google-auth-library
    try {
      const ticket = await client.verifyIdToken({
        idToken: tokenId,
        audience: process.env.GOOGLE_CLIENT_ID,
      });
      const payload = ticket.getPayload();
      email = payload.email;
      name = payload.name;
      picture = payload.picture;
      console.log('✅ Token verified via verifyIdToken:', email);
    } catch (verifyErr) {
      console.warn('⚠️  verifyIdToken failed, trying tokeninfo fallback:', verifyErr.message);

      // Fallback: call Google's tokeninfo endpoint
      try {
        const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${tokenId}`);
        const info = await response.json();

        if (info.error || info.aud !== process.env.GOOGLE_CLIENT_ID) {
          console.error('❌ tokeninfo fallback also failed:', info);
          return res.status(401).json({ message: 'Invalid Google Token' });
        }

        email = info.email;
        name = info.name;
        picture = info.picture;
        console.log('✅ Token verified via tokeninfo fallback:', email);
      } catch (fallbackErr) {
        console.error('❌ Both verification methods failed:', fallbackErr.message);
        return res.status(401).json({ message: 'Google Token verification failed' });
      }
    }

    let user = await User.findOne({ personal_email: email });
    if (!user) {
      user = await User.create({
        name,
        personal_email: email,
        profilePhoto: picture,
      });
      console.log('✅ New user created:', email);
    } else {
      console.log('✅ Existing user found:', email);
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.personal_email,
      verificationStatus: user.verificationStatus,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('❌ googleLogin error:', error.message);
    res.status(500).json({ message: error.message });
  }
};

export const updateProfile = async (req, res) => {
  const { institution_email, phone, bio, socialHandles, interests } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Save profile fields first (so they persist even if email validation fails)
    if (phone !== undefined) user.phone = phone;
    if (bio !== undefined) user.bio = bio;
    if (socialHandles !== undefined) user.socialHandles = socialHandles;
    if (interests !== undefined) user.interests = interests;

    if (institution_email && institution_email !== user.institution_email) {
      const domain = institution_email.split('@')[1];
      const uni = findUniversityByDomain(domain);
      if (!uni) {
        // Still save the other fields before returning the error
        await user.save();
        return res.status(400).json({ message: 'Invalid institution email domain. Ensure it is a valid university.' });
      }

      let circle = await Circle.findOne({ mail_extension: domain });
      if (!circle) {
        circle = await Circle.create({
          institution_name: uni.name,
          mail_extension: domain,
          location: uni.country
        });
      }

      user.institution_email = institution_email;
      user.collegeName = uni.name;
      user.circle_id = circle._id;
      user.verificationStatus = true;

      const userCircleExists = await UserCircle.findOne({ user_id: user._id, circle_id: circle._id });
      if (!userCircleExists) {
        await UserCircle.create({ user_id: user._id, circle_id: circle._id });
        circle.members_count += 1;
        await circle.save();
      }
    }

    await user.save();

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('circle_id');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('circle_id');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
