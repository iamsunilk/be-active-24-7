
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

class ApiService {
  static String get baseUrl {
    if (kIsWeb) {
      return 'http://localhost:5000/api';
    }

    if (defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:5000/api';
    }

    return 'http://localhost:5000/api';
  }

  static const String tokenKey = 'beactive_token';
  static const String userIdKey = 'user_id';
  static const String fullNameKey = 'full_name';
  static const String emailKey = 'email';
  static const String roleKey = 'role';

  // --------------------------------------------------
  // COMMON HELPERS
  // --------------------------------------------------

  static Future<String?> getToken() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(tokenKey);
  }

  static Future<Map<String, String>> _headers({
    bool authenticated = true,
  }) async {
    final headers = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    if (authenticated) {
      final token = await getToken();

      if (token != null && token.isNotEmpty) {
        headers['Authorization'] = 'Bearer $token';
      }
    }

    return headers;
  }

  static dynamic _decode(http.Response response) {
    if (response.body.isEmpty) {
      return null;
    }

    try {
      return jsonDecode(response.body);
    } catch (_) {
      return response.body;
    }
  }

  static String _errorMessage(http.Response response) {
    final data = _decode(response);

    if (data is Map) {
      if (data['message'] != null) {
        return data['message'].toString();
      }

      if (data['title'] != null) {
        return data['title'].toString();
      }

      if (data['detail'] != null) {
        return data['detail'].toString();
      }

      if (data['errors'] is Map) {
        final errors = data['errors'] as Map;

        return errors.values
            .expand((value) => value is List ? value : [value])
            .join('\n');
      }
    }

    if (data is String && data.isNotEmpty) {
      return data;
    }

    return 'Request failed (${response.statusCode}). Please try again.';
  }

  static dynamic _checkResponse(http.Response response) {
    if (response.statusCode >= 200 &&
        response.statusCode < 300) {
      return _decode(response);
    }

    throw Exception(_errorMessage(response));
  }

  static Uri _uri(String path) {
    return Uri.parse('$baseUrl$path');
  }

  static Future<dynamic> _get(
    String path, {
    bool authenticated = true,
  }) async {
    final response = await http.get(
      _uri(path),
      headers: await _headers(authenticated: authenticated),
    );

    return _checkResponse(response);
  }

  static Future<dynamic> _post(
    String path,
    Map<String, dynamic> body, {
    bool authenticated = true,
  }) async {
    final response = await http.post(
      _uri(path),
      headers: await _headers(authenticated: authenticated),
      body: jsonEncode(body),
    );

    return _checkResponse(response);
  }

  static Future<dynamic> _put(
    String path,
    Map<String, dynamic> body,
  ) async {
    final response = await http.put(
      _uri(path),
      headers: await _headers(),
      body: jsonEncode(body),
    );

    return _checkResponse(response);
  }

  static Future<dynamic> _delete(String path) async {
    final response = await http.delete(
      _uri(path),
      headers: await _headers(),
    );

    return _checkResponse(response);
  }

  // --------------------------------------------------
  // AUTHENTICATION
  // --------------------------------------------------

  static Future<Map<String, dynamic>> login(
    String email,
    String password,
  ) async {
    final response = await http.post(
      _uri('/auth/login'),
      headers: await _headers(authenticated: false),
      body: jsonEncode({
        'email': email.trim(),
        'password': password,
      }),
    );

    final data = _checkResponse(response);

    if (data is! Map) {
      throw Exception('Invalid login response from server.');
    }

    final result = Map<String, dynamic>.from(data);

    final prefs = await SharedPreferences.getInstance();

    await prefs.setString(
      tokenKey,
      result['token']?.toString() ?? '',
    );

    await prefs.setString(
      userIdKey,
      result['userId']?.toString() ?? '',
    );

    await prefs.setString(
      fullNameKey,
      result['fullName']?.toString() ?? '',
    );

    await prefs.setString(
      emailKey,
      result['email']?.toString() ?? email,
    );

    await prefs.setString(
      roleKey,
      result['role']?.toString() ?? 'Customer',
    );

    return result;
  }

  static Future<Map<String, dynamic>> register({
    required String fullName,
    required String email,
    required String phone,
    required String password,
  }) async {
    final response = await http.post(
      _uri('/auth/register/customer'),
      headers: await _headers(authenticated: false),
      body: jsonEncode({
        'fullName': fullName.trim(),
        'email': email.trim(),
        'phone': phone.trim(),
        'password': password,
      }),
    );

    final data = _checkResponse(response);

    if (data is! Map) {
      throw Exception('Invalid registration response.');
    }

    final result = Map<String, dynamic>.from(data);

    final prefs = await SharedPreferences.getInstance();

    await prefs.setString(
      tokenKey,
      result['token']?.toString() ?? '',
    );

    await prefs.setString(
      userIdKey,
      result['userId']?.toString() ?? '',
    );

    await prefs.setString(
      fullNameKey,
      result['fullName']?.toString() ?? fullName,
    );

    await prefs.setString(
      emailKey,
      result['email']?.toString() ?? email,
    );

    await prefs.setString(
      roleKey,
      result['role']?.toString() ?? 'Customer',
    );

    return result;
  }

  static Future<void> logout() async {
    final prefs = await SharedPreferences.getInstance();

    await prefs.remove(tokenKey);
    await prefs.remove(userIdKey);
    await prefs.remove(fullNameKey);
    await prefs.remove(emailKey);
    await prefs.remove(roleKey);
  }

  static Future<Map<String, dynamic>> getProfile() async {
    final data = await _get('/auth/me');

    return Map<String, dynamic>.from(data);
  }

  // --------------------------------------------------
  // VEHICLES
  // --------------------------------------------------

  static Future<List<dynamic>> getVehicles() async {
    final data = await _get('/vehicles');

    return List<dynamic>.from(data);
  }

  static Future<dynamic> addVehicle({
    required String brand,
    required String model,
    required String plateNumber,
    required String transmission,
    required bool isDefault,
  }) async {
    return _post('/vehicles', {
      'brand': brand,
      'model': model,
      'plateNumber': plateNumber,
      'transmission': transmission,
      'isDefault': isDefault,
    });
  }

  static Future<dynamic> updateVehicle({
    required String id,
    required String brand,
    required String model,
    required String plateNumber,
    required String transmission,
    required bool isDefault,
  }) async {
    return _put('/vehicles/$id', {
      'brand': brand,
      'model': model,
      'plateNumber': plateNumber,
      'transmission': transmission,
      'isDefault': isDefault,
    });
  }

  static Future<void> deleteVehicle(String id) async {
    await _delete('/vehicles/$id');
  }

  // --------------------------------------------------
  // FARE ESTIMATE
  // --------------------------------------------------

  static Future<Map<String, dynamic>> estimateFare({
    required String type,
    required double pickupLat,
    required double pickupLng,
    double? dropLat,
    double? dropLng,
    String? dropAddress,
    int? bookedHours,
    int? bookedDays,
    required DateTime scheduledAt,
  }) async {
    final data = await _post('/bookings/estimate', {
      'type': type,
      'pickupLat': pickupLat,
      'pickupLng': pickupLng,
      'dropLat': dropLat,
      'dropLng': dropLng,
      'dropAddress': dropAddress,
      'bookedHours': bookedHours,
      'bookedDays': bookedDays,
      'scheduledAt': scheduledAt.toUtc().toIso8601String(),
    });

    return Map<String, dynamic>.from(data);
  }

  // --------------------------------------------------
  // CREATE BOOKING
  // --------------------------------------------------

  static Future<Map<String, dynamic>> createBooking({
    required String vehicleId,
    required String type,
    required String pickupAddress,
    required double pickupLat,
    required double pickupLng,
    String? dropAddress,
    double? dropLat,
    double? dropLng,
    required DateTime scheduledAt,
    int? bookedHours,
    int? bookedDays,
  }) async {
    final data = await _post('/bookings', {
      'vehicleId': vehicleId,
      'type': type,
      'pickupAddress': pickupAddress,
      'pickupLat': pickupLat,
      'pickupLng': pickupLng,
      'dropAddress': dropAddress,
      'dropLat': dropLat,
      'dropLng': dropLng,
      'scheduledAt': scheduledAt.toUtc().toIso8601String(),
      'bookedHours': bookedHours,
      'bookedDays': bookedDays,
    });

    return Map<String, dynamic>.from(data);
  }

  // --------------------------------------------------
  // CUSTOMER BOOKINGS
  // --------------------------------------------------

  static Future<List<dynamic>> getMyBookings({
    int page = 1,
    int pageSize = 20,
  }) async {
    final data = await _get(
      '/bookings/my?page=$page&pageSize=$pageSize',
    );

    return List<dynamic>.from(data);
  }

  static Future<Map<String, dynamic>> getBookingDetails(
    String bookingId,
  ) async {
    final data = await _get('/bookings/$bookingId');

    return Map<String, dynamic>.from(data);
  }

  static Future<void> cancelBooking(
    String bookingId, {
    String reason = 'Cancelled by customer',
  }) async {
    final response = await http.post(
      _uri('/bookings/$bookingId/cancel'),
      headers: await _headers(),
      body: jsonEncode(reason),
    );

    _checkResponse(response);
  }

  // --------------------------------------------------
  // LIVE DRIVER TRACKING
  // --------------------------------------------------

  static Future<Map<String, dynamic>> getTracking(
    String bookingId,
  ) async {
    final data = await _get('/bookings/$bookingId/tracking');

    return Map<String, dynamic>.from(data);
  }

  // --------------------------------------------------
  // RATE DRIVER
  // --------------------------------------------------

  static Future<void> rateDriver({
    required String bookingId,
    required int stars,
    String? comment,
  }) async {
    await _post('/bookings/$bookingId/rate', {
      'stars': stars,
      'comment': comment,
    });
  }
}
