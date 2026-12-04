class SuccessResponse {
  constructor({ statusCode = 200, message = 'OK', data = null, pagination = undefined } = {}) {
    this.statusCode = statusCode;
    this.message = message;
    this.data = data;
    this.pagination = pagination;
  }

  toJSON() {
    const body = {
      success: true,
      statusCode: this.statusCode,
      message: this.message,
      data: this.data,
    };

    if (this.pagination !== undefined) {
      body.pagination = this.pagination;
    }

    return body;
  }

  send(res) {
    return res.status(this.statusCode).json(this.toJSON());
  }
}

class OkResponse extends SuccessResponse {
  constructor({ message = 'OK', data = null } = {}) {
    super({ statusCode: 200, message, data });
  }
}

class CreatedResponse extends SuccessResponse {
  constructor({ message = 'Created', data = null } = {}) {
    super({ statusCode: 201, message, data });
  }
}

class PaginatedResponse extends SuccessResponse {
  constructor({ message = 'OK', data = [], pagination } = {}) {
    super({ statusCode: 200, message, data, pagination });
  }
}

module.exports = {
  SuccessResponse,
  OkResponse,
  CreatedResponse,
  PaginatedResponse,
};
