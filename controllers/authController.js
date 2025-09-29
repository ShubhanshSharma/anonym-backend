const { User, Plan, Admin } = require('../models');
const { generateToken, successResponse, errorResponse } = require('../utils');

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // 1. Check if email already exists in either Admins or Users table
    const existingAdmin = await Admin.findOne({ where: { email } });
    const existingUser = await User.findOne({ where: { email } });

    if (existingAdmin || existingUser) {
      return errorResponse(res, 'Email is already in use', 400);
    }

    // 2. Find the default 'Basic' plan
    const basicPlan = await Plan.findOne({ where: { name: 'Basic' } });

    if (!basicPlan) {
      // This is a server configuration error if the basic plan is not seeded
      console.error("Critical: 'Basic' plan not found in the database.");
      return errorResponse(res, 'Server setup error, cannot register account.', 500);
    }

    // 3. Create the new admin with details from the Basic plan
    const admin = await Admin.create({
      name,
      email,
      password,
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff`,
      planId: basicPlan.id,
      rooms: basicPlan.max_rooms,
      user_count: basicPlan.max_users,
      purchase_date: new Date(), // Set the purchase date to now
    });

    // 4. Generate a JWT token for the new admin
    const token = generateToken(admin.id);

    // 5. Return the new admin's data (without the password) and the token
    const adminData = admin.toPublicJSON();

    return successResponse(res, {
      admin: adminData,
      token,
    }, 'Admin registered successfully', 201);

  } catch (error) {
    console.error('Admin Register Error:', error);
    return errorResponse(res, 'Failed to register admin due to a server error', 500);
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ where: { email } });
    if (!user) {
      return errorResponse(res, 'Invalid email or password', 401);
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return errorResponse(res, 'Invalid email or password', 401);
    }

    // Update user status
    await user.update({
      is_online: true,
      last_seen: new Date(),
    });

    // Generate token
    const token = generateToken(user.id);

    // Return user data without password
    const userData = user.toPublicJSON();

    return successResponse(res, {
      user: userData,
      token,
    }, 'Login successful');

  } catch (error) {
    console.error('Login error:', error);
    return errorResponse(res, 'Failed to login', 500);
  }
};

const logout = async (req, res) => {
  try {
    const userId = req.user.id;

    // Update user status
    await User.update(
      {
        is_online: false,
        last_seen: new Date(),
      },
      {
        where: { id: userId }
      }
    );

    return successResponse(res, null, 'Logout successful');

  } catch (error) {
    console.error('Logout error:', error);
    return errorResponse(res, 'Failed to logout', 500);
  }
};

const getProfile = async (req, res) => {
  try {
    const user = req.user.toPublicJSON();
    return successResponse(res, { user }, 'Profile retrieved successfully');
  } catch (error) {
    console.error('Get profile error:', error);
    return errorResponse(res, 'Failed to get profile', 500);
  }
};

const updateProfile = async (req, res) => {
  try {
    const userId = req.user.id;
    const { name } = req.body;

    const user = await User.findByPk(userId);
    if (!user) {
      return errorResponse(res, 'User not found', 404);
    }

    await user.update({ name });
    const updatedUser = user.toPublicJSON();

    return successResponse(res, { user: updatedUser }, 'Profile updated successfully');

  } catch (error) {
    console.error('Update profile error:', error);
    return errorResponse(res, 'Failed to update profile', 500);
  }
};

module.exports = {
  register,
  login,
  logout,
  getProfile,
  updateProfile,
};