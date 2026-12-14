/* eslint-disable */
/* tslint:disable */
// @ts-nocheck
/*
 * ---------------------------------------------------------------
 * ## THIS FILE WAS GENERATED VIA SWAGGER-TYPESCRIPT-API        ##
 * ##                                                           ##
 * ## AUTHOR: acacode                                           ##
 * ## SOURCE: https://github.com/acacode/swagger-typescript-api ##
 * ---------------------------------------------------------------
 */

export interface LoginResponse {
  token: string;
  /** @format guid */
  id: string;
  email: string;
  role: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CalendarDto {
  /** @format date */
  from: string;
  /** @format date */
  to: string;
  employees: CalendarEmployeeDto[];
  days: CalendarDayDto[];
}

export interface CalendarEmployeeDto {
  /** @format guid */
  employeeId: string;
  name: string;
  periods: CalendarPeriodDto[];
}

export interface CalendarPeriodDto {
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
  status: string;
}

export interface CalendarDayDto {
  /** @format date */
  date: string;
  closedReason?: string | null;
  /** @format int32 */
  scheduled: number;
  /** @format int32 */
  absent: number;
  /** @format int32 */
  present: number;
}

export interface ChangeLogEntryDto {
  /** @format guid */
  id: string;
  /** @format date-time */
  atUtc: string;
  by: string;
  text: string;
}

export interface EmployeeDto {
  /** @format guid */
  id: string;
  /** @format guid */
  userId: string;
  email: string;
  fullName: string;
  /** @format date */
  hireDate: string;
  /** @format date */
  endDate?: string | null;
  /** @format decimal */
  weeklyHours: number;
}

export interface CreateEmployeeRequest {
  email: string;
  password: string;
  fullName: string;
  /** @format date */
  hireDate: string;
  days: WorkDayDto[];
}

export interface WorkDayDto {
  /** @format int32 */
  weekday: number;
  from?: string | null;
  to?: string | null;
}

export interface DeactivateEmployeeRequest {
  /** @format date */
  endDate: string;
}

export interface UpdateEmployeeRequest {
  fullName: string;
  email: string;
}

export interface WorkScheduleDto {
  /** @format guid */
  employeeId: string;
  /** @format date */
  validFrom: string;
  days: WorkDayDto[];
}

export interface AddScheduleRequest {
  /** @format date */
  validFrom: string;
  days: WorkDayDto[];
}

export interface RequestPreviewDto {
  account: string;
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
  /** @format decimal */
  totalHours: number;
  days: RequestDayDto[];
  /** @format decimal */
  availableBefore: number;
  /** @format decimal */
  availableAfter: number;
  canSubmit: boolean;
  problems: string[];
}

export interface RequestDayDto {
  /** @format date */
  date: string;
  /** @format decimal */
  hours: number;
  note: string;
}

export interface SubmitHolidayRequest {
  account: string;
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
  comment?: string | null;
}

export interface HolidayRequestDto {
  /** @format guid */
  id: string;
  /** @format guid */
  employeeId: string;
  employeeName: string;
  account: string;
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
  /** @format decimal */
  hours: number;
  status: string;
  comment?: string | null;
  /** @format date-time */
  createdAtUtc: string;
  decisionNote?: string | null;
  /** @format date-time */
  decidedAtUtc?: string | null;
}

export interface StatusDto {
  status: string;
}

export interface DecideRequest {
  note?: string | null;
}

export interface CancellationReasonRequest {
  reason: string;
}

export interface RequestEventDto {
  eventType: string;
  by: string;
  /** @format date-time */
  atUtc: string;
  note?: string | null;
}

export interface OutlookDto {
  account: string;
  /** @format date */
  startDate: string;
  /** @format date */
  endDate: string;
  /** @format int32 */
  workingDays: number;
  /** @format decimal */
  totalHours: number;
  /** @format decimal */
  availableOnStart: number;
  problems: string[];
}

export interface HolidayRuleDto {
  /** @format guid */
  id: string;
  key: string;
  value: string;
  /** @format date */
  effectiveFrom: string;
  /** @format guid */
  createdByUserId?: string | null;
  /** @format date-time */
  createdAtUtc: string;
}

export interface AddHolidayRuleRequest {
  key: string;
  value: string;
  /** @format date */
  effectiveFrom: string;
}

export interface ApplyPresetRequest {
  presetName: string;
  /** @format date */
  effectiveFrom: string;
}

export interface BalanceDto {
  /** @format guid */
  employeeId: string;
  /** @format date */
  date: string;
  includesProjection: boolean;
  accounts: BalanceLineDto[];
}

export interface BalanceLineDto {
  account: string;
  /** @format decimal */
  totalHours: number;
  /** @format decimal */
  availableHours: number;
}

export interface LedgerEntryDto {
  /** @format guid */
  id: string;
  account: string;
  entryType: string;
  /** @format date */
  entryDate: string;
  /** @format decimal */
  hours: number;
  /** @format guid */
  requestId?: string | null;
  note: string;
  /** @format date */
  expiresOn?: string | null;
}

export interface ExpiryFlagDto {
  /** @format guid */
  employeeId: string;
  employeeName: string;
  account: string;
  /** @format date */
  expiresOn: string;
  /** @format int32 */
  daysLeft: number;
  /** @format decimal */
  remainingHours: number;
  /** @format decimal */
  mustBeTakenHours: number;
  /** @format decimal */
  transferOrPayoutHours: number;
  advice: string;
}

export interface SettlementDto {
  /** @format guid */
  employeeId: string;
  employeeName: string;
  account: string;
  kind: string;
  /** @format date */
  date: string;
  /** @format decimal */
  hours: number;
  note: string;
}

export interface NonWorkingDayDto {
  /** @format guid */
  id: string;
  /** @format date */
  date: string;
  name: string;
  kind: string;
}

export interface AddCompanyDayRequest {
  /** @format date */
  date: string;
  name: string;
}

export interface ReportObstacleRequest {
  /** @format guid */
  holidayRequestId: string;
  type: string;
  /** @format date */
  fromDate: string;
  /** @format date */
  toDate: string;
  documentationReference: string;
}

export interface ObstacleDto {
  /** @format guid */
  id: string;
  /** @format guid */
  holidayRequestId: string;
  /** @format guid */
  employeeId: string;
  employeeName: string;
  type: string;
  /** @format date */
  fromDate: string;
  /** @format date */
  toDate: string;
  /** @format decimal */
  hours: number;
  documentationReference: string;
  status: string;
  /** @format date-time */
  createdAtUtc: string;
  decisionNote?: string | null;
  /** @format date-time */
  decidedAtUtc?: string | null;
}

export interface RoleDto {
  /** @format guid */
  id: string;
  roleName: string;
}

export interface TransferOptionsDto {
  enabled: boolean;
  message?: string | null;
  options: TransferOptionDto[];
}

export interface TransferOptionDto {
  account: string;
  /** @format date */
  sourceExpiresOn: string;
  /** @format date */
  deadline: string;
  /** @format date */
  newExpiresOn: string;
  /** @format decimal */
  remainingHours: number;
  /** @format decimal */
  maxTransferableHours: number;
}

export interface SubmitTransferRequest {
  account: string;
  /** @format date */
  sourceExpiresOn: string;
  /** @format decimal */
  hours: number;
  comment?: string | null;
}

export interface TransferRequestDto {
  /** @format guid */
  id: string;
  /** @format guid */
  employeeId: string;
  employeeName: string;
  account: string;
  /** @format date */
  sourceExpiresOn: string;
  /** @format decimal */
  hours: number;
  status: string;
  comment?: string | null;
  /** @format date-time */
  createdAtUtc: string;
  agreementReference?: string | null;
  decisionNote?: string | null;
  /** @format date-time */
  decidedAtUtc?: string | null;
}

export interface ApproveTransferRequest {
  agreementReference: string;
  note?: string | null;
}

export interface UserDto {
  /** @format guid */
  id: string;
  email: string;
  role: string;
}

export interface CreateUserRequest {
  email: string;
  /** @format guid */
  roleId: string;
  password: string;
}

export interface UpdateUserRequest {
  email: string;
  /** @format guid */
  roleId: string;
  password?: string | null;
}

export type QueryParamsType = Record<string | number, any>;
export type ResponseFormat = keyof Omit<Body, "body" | "bodyUsed">;

export interface FullRequestParams extends Omit<RequestInit, "body"> {
  /** set parameter to `true` for call `securityWorker` for this request */
  secure?: boolean;
  /** request path */
  path: string;
  /** content type of request body */
  type?: ContentType;
  /** query params */
  query?: QueryParamsType;
  /** format of response (i.e. response.json() -> format: "json") */
  format?: ResponseFormat;
  /** request body */
  body?: unknown;
  /** base url */
  baseUrl?: string;
  /** request cancellation token */
  cancelToken?: CancelToken;
}

export type RequestParams = Omit<
  FullRequestParams,
  "body" | "method" | "query" | "path"
>;

export interface ApiConfig<SecurityDataType = unknown> {
  baseUrl?: string;
  baseApiParams?: Omit<RequestParams, "baseUrl" | "cancelToken" | "signal">;
  securityWorker?: (
    securityData: SecurityDataType | null,
  ) => Promise<RequestParams | void> | RequestParams | void;
  customFetch?: typeof fetch;
}

export interface HttpResponse<D extends unknown, E extends unknown = unknown>
  extends Response {
  data: D;
  error: E;
}

type CancelToken = Symbol | string | number;

export enum ContentType {
  Json = "application/json",
  JsonApi = "application/vnd.api+json",
  FormData = "multipart/form-data",
  UrlEncoded = "application/x-www-form-urlencoded",
  Text = "text/plain",
}

export class HttpClient<SecurityDataType = unknown> {
  public baseUrl: string = "http://localhost:5251";
  private securityData: SecurityDataType | null = null;
  private securityWorker?: ApiConfig<SecurityDataType>["securityWorker"];
  private abortControllers = new Map<CancelToken, AbortController>();
  private customFetch = (...fetchParams: Parameters<typeof fetch>) =>
    fetch(...fetchParams);

  private baseApiParams: RequestParams = {
    credentials: "same-origin",
    headers: {},
    redirect: "follow",
    referrerPolicy: "no-referrer",
  };

  constructor(apiConfig: ApiConfig<SecurityDataType> = {}) {
    Object.assign(this, apiConfig);
  }

  public setSecurityData = (data: SecurityDataType | null) => {
    this.securityData = data;
  };

  protected encodeQueryParam(key: string, value: any) {
    const encodedKey = encodeURIComponent(key);
    return `${encodedKey}=${encodeURIComponent(typeof value === "number" ? value : `${value}`)}`;
  }

  protected addQueryParam(query: QueryParamsType, key: string) {
    return this.encodeQueryParam(key, query[key]);
  }

  protected addArrayQueryParam(query: QueryParamsType, key: string) {
    const value = query[key];
    return value.map((v: any) => this.encodeQueryParam(key, v)).join("&");
  }

  protected toQueryString(rawQuery?: QueryParamsType): string {
    const query = rawQuery || {};
    const keys = Object.keys(query).filter(
      (key) => "undefined" !== typeof query[key],
    );
    return keys
      .map((key) =>
        Array.isArray(query[key])
          ? this.addArrayQueryParam(query, key)
          : this.addQueryParam(query, key),
      )
      .join("&");
  }

  protected addQueryParams(rawQuery?: QueryParamsType): string {
    const queryString = this.toQueryString(rawQuery);
    return queryString ? `?${queryString}` : "";
  }

  private contentFormatters: Record<ContentType, (input: any) => any> = {
    [ContentType.Json]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.JsonApi]: (input: any) =>
      input !== null && (typeof input === "object" || typeof input === "string")
        ? JSON.stringify(input)
        : input,
    [ContentType.Text]: (input: any) =>
      input !== null && typeof input !== "string"
        ? JSON.stringify(input)
        : input,
    [ContentType.FormData]: (input: any) => {
      if (input instanceof FormData) {
        return input;
      }

      return Object.keys(input || {}).reduce((formData, key) => {
        const property = input[key];
        formData.append(
          key,
          property instanceof Blob
            ? property
            : typeof property === "object" && property !== null
              ? JSON.stringify(property)
              : `${property}`,
        );
        return formData;
      }, new FormData());
    },
    [ContentType.UrlEncoded]: (input: any) => this.toQueryString(input),
  };

  protected mergeRequestParams(
    params1: RequestParams,
    params2?: RequestParams,
  ): RequestParams {
    return {
      ...this.baseApiParams,
      ...params1,
      ...(params2 || {}),
      headers: {
        ...(this.baseApiParams.headers || {}),
        ...(params1.headers || {}),
        ...((params2 && params2.headers) || {}),
      },
    };
  }

  protected createAbortSignal = (
    cancelToken: CancelToken,
  ): AbortSignal | undefined => {
    if (this.abortControllers.has(cancelToken)) {
      const abortController = this.abortControllers.get(cancelToken);
      if (abortController) {
        return abortController.signal;
      }
      return void 0;
    }

    const abortController = new AbortController();
    this.abortControllers.set(cancelToken, abortController);
    return abortController.signal;
  };

  public abortRequest = (cancelToken: CancelToken) => {
    const abortController = this.abortControllers.get(cancelToken);

    if (abortController) {
      abortController.abort();
      this.abortControllers.delete(cancelToken);
    }
  };

  public request = async <T = any, E = any>({
    body,
    secure,
    path,
    type,
    query,
    format,
    baseUrl,
    cancelToken,
    ...params
  }: FullRequestParams): Promise<T> => {
    const secureParams =
      ((typeof secure === "boolean" ? secure : this.baseApiParams.secure) &&
        this.securityWorker &&
        (await this.securityWorker(this.securityData))) ||
      {};
    const requestParams = this.mergeRequestParams(params, secureParams);
    const queryString = query && this.toQueryString(query);
    const payloadFormatter = this.contentFormatters[type || ContentType.Json];
    const responseFormat = format || requestParams.format;

    return this.customFetch(
      `${baseUrl || this.baseUrl || ""}${path}${queryString ? `?${queryString}` : ""}`,
      {
        ...requestParams,
        headers: {
          ...(requestParams.headers || {}),
          ...(type && type !== ContentType.FormData
            ? { "Content-Type": type }
            : {}),
        },
        signal:
          (cancelToken
            ? this.createAbortSignal(cancelToken)
            : requestParams.signal) || null,
        body:
          typeof body === "undefined" || body === null
            ? null
            : payloadFormatter(body),
      },
    ).then(async (response) => {
      const r = response as HttpResponse<T, E>;
      r.data = null as unknown as T;
      r.error = null as unknown as E;

      const responseToParse = responseFormat ? response.clone() : response;
      const data = !responseFormat
        ? r
        : await responseToParse[responseFormat]()
            .then((data) => {
              if (r.ok) {
                r.data = data;
              } else {
                r.error = data;
              }
              return r;
            })
            .catch((e) => {
              r.error = e;
              return r;
            });

      if (cancelToken) {
        this.abortControllers.delete(cancelToken);
      }

      if (!response.ok) throw data;
      return data.data;
    });
  };
}

/**
 * @title My Title
 * @version 1.0.0
 * @baseUrl http://localhost:5251
 */
export class Api<
  SecurityDataType extends unknown,
> extends HttpClient<SecurityDataType> {
  api = {
    /**
     * No description
     *
     * @tags Auth
     * @name AuthLogin
     * @request POST:/api/Auth/login
     */
    authLogin: (data: LoginRequest, params: RequestParams = {}) =>
      this.request<LoginResponse, any>({
        path: `/api/Auth/login`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Calendar
     * @name CalendarGet
     * @request GET:/api/Calendar
     */
    calendarGet: (
      query?: {
        /** @format date */
        from?: string | null;
        /** @format date */
        to?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<CalendarDto, any>({
        path: `/api/Calendar`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags ChangeLog
     * @name ChangeLogGetAll
     * @request GET:/api/ChangeLog
     */
    changeLogGetAll: (params: RequestParams = {}) =>
      this.request<ChangeLogEntryDto[], any>({
        path: `/api/ChangeLog`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeGetEmployees
     * @request GET:/api/Employee
     */
    employeeGetEmployees: (params: RequestParams = {}) =>
      this.request<EmployeeDto[], any>({
        path: `/api/Employee`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeCreateEmployee
     * @request POST:/api/Employee
     */
    employeeCreateEmployee: (
      data: CreateEmployeeRequest,
      params: RequestParams = {},
    ) =>
      this.request<string, any>({
        path: `/api/Employee`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeDeactivate
     * @request POST:/api/Employee/{id}/deactivate
     */
    employeeDeactivate: (
      id: string,
      data: DeactivateEmployeeRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/Employee/${id}/deactivate`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeUpdateEmployee
     * @request PUT:/api/Employee/{id}
     */
    employeeUpdateEmployee: (
      id: string,
      data: UpdateEmployeeRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/Employee/${id}`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeGetSchedules
     * @request GET:/api/Employee/schedules
     */
    employeeGetSchedules: (params: RequestParams = {}) =>
      this.request<WorkScheduleDto[], any>({
        path: `/api/Employee/schedules`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Employee
     * @name EmployeeAddSchedule
     * @request POST:/api/Employee/{id}/schedules
     */
    employeeAddSchedule: (
      id: string,
      data: AddScheduleRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/Employee/${id}/schedules`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestPreview
     * @request POST:/api/HolidayRequest/preview
     */
    holidayRequestPreview: (
      data: SubmitHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<RequestPreviewDto, any>({
        path: `/api/HolidayRequest/preview`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestSubmit
     * @request POST:/api/HolidayRequest
     */
    holidayRequestSubmit: (
      data: SubmitHolidayRequest,
      params: RequestParams = {},
    ) =>
      this.request<string, any>({
        path: `/api/HolidayRequest`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestGetAll
     * @request GET:/api/HolidayRequest
     */
    holidayRequestGetAll: (
      query?: {
        status?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<HolidayRequestDto[], any>({
        path: `/api/HolidayRequest`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestMine
     * @request GET:/api/HolidayRequest/mine
     */
    holidayRequestMine: (params: RequestParams = {}) =>
      this.request<HolidayRequestDto[], any>({
        path: `/api/HolidayRequest/mine`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestWithdraw
     * @request POST:/api/HolidayRequest/{id}/withdraw
     */
    holidayRequestWithdraw: (id: string, params: RequestParams = {}) =>
      this.request<StatusDto, any>({
        path: `/api/HolidayRequest/${id}/withdraw`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestApprove
     * @request POST:/api/HolidayRequest/{id}/approve
     */
    holidayRequestApprove: (
      id: string,
      data: DecideRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/HolidayRequest/${id}/approve`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestReject
     * @request POST:/api/HolidayRequest/{id}/reject
     */
    holidayRequestReject: (
      id: string,
      data: DecideRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/HolidayRequest/${id}/reject`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestRequestCancellation
     * @request POST:/api/HolidayRequest/{id}/cancel-request
     */
    holidayRequestRequestCancellation: (
      id: string,
      data: CancellationReasonRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/HolidayRequest/${id}/cancel-request`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestApproveCancellation
     * @request POST:/api/HolidayRequest/{id}/approve-cancellation
     */
    holidayRequestApproveCancellation: (
      id: string,
      data: DecideRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/HolidayRequest/${id}/approve-cancellation`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestDenyCancellation
     * @request POST:/api/HolidayRequest/{id}/deny-cancellation
     */
    holidayRequestDenyCancellation: (
      id: string,
      data: DecideRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/HolidayRequest/${id}/deny-cancellation`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestEvents
     * @request GET:/api/HolidayRequest/{id}/events
     */
    holidayRequestEvents: (id: string, params: RequestParams = {}) =>
      this.request<RequestEventDto[], any>({
        path: `/api/HolidayRequest/${id}/events`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRequest
     * @name HolidayRequestOutlook
     * @request GET:/api/HolidayRequest/outlook
     */
    holidayRequestOutlook: (
      query?: {
        account?: string;
        /** @format date */
        start?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<OutlookDto, any>({
        path: `/api/HolidayRequest/outlook`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRule
     * @name HolidayRuleGetHistory
     * @request GET:/api/HolidayRule
     */
    holidayRuleGetHistory: (params: RequestParams = {}) =>
      this.request<HolidayRuleDto[], any>({
        path: `/api/HolidayRule`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRule
     * @name HolidayRuleAddRule
     * @request POST:/api/HolidayRule
     */
    holidayRuleAddRule: (
      data: AddHolidayRuleRequest,
      params: RequestParams = {},
    ) =>
      this.request<string, any>({
        path: `/api/HolidayRule`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRule
     * @name HolidayRuleGetCurrent
     * @request GET:/api/HolidayRule/current
     */
    holidayRuleGetCurrent: (
      query?: {
        /** @format date */
        date?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<HolidayRuleDto[], any>({
        path: `/api/HolidayRule/current`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRule
     * @name HolidayRuleGetPresets
     * @request GET:/api/HolidayRule/presets
     */
    holidayRuleGetPresets: (params: RequestParams = {}) =>
      this.request<string[], any>({
        path: `/api/HolidayRule/presets`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags HolidayRule
     * @name HolidayRuleApplyPreset
     * @request POST:/api/HolidayRule/presets/apply
     */
    holidayRuleApplyPreset: (
      data: ApplyPresetRequest,
      params: RequestParams = {},
    ) =>
      this.request<number, any>({
        path: `/api/HolidayRule/presets/apply`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerMyBalance
     * @request GET:/api/Ledger/me/balance
     */
    ledgerMyBalance: (
      query?: {
        /** @format date */
        date?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<BalanceDto, any>({
        path: `/api/Ledger/me/balance`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerMyEntries
     * @request GET:/api/Ledger/me/entries
     */
    ledgerMyEntries: (params: RequestParams = {}) =>
      this.request<LedgerEntryDto[], any>({
        path: `/api/Ledger/me/entries`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerEmployeeBalance
     * @request GET:/api/Ledger/{employeeId}/balance
     */
    ledgerEmployeeBalance: (
      employeeId: string,
      query?: {
        /** @format date */
        date?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<BalanceDto, any>({
        path: `/api/Ledger/${employeeId}/balance`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerEmployeeEntries
     * @request GET:/api/Ledger/{employeeId}/entries
     */
    ledgerEmployeeEntries: (employeeId: string, params: RequestParams = {}) =>
      this.request<LedgerEntryDto[], any>({
        path: `/api/Ledger/${employeeId}/entries`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerMyExpiry
     * @request GET:/api/Ledger/me/expiry
     */
    ledgerMyExpiry: (params: RequestParams = {}) =>
      this.request<ExpiryFlagDto[], any>({
        path: `/api/Ledger/me/expiry`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerEmployeeExpiry
     * @request GET:/api/Ledger/employee/{employeeId}/expiry
     */
    ledgerEmployeeExpiry: (employeeId: string, params: RequestParams = {}) =>
      this.request<ExpiryFlagDto[], any>({
        path: `/api/Ledger/employee/${employeeId}/expiry`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerCompanyExpiry
     * @request GET:/api/Ledger/expiry
     */
    ledgerCompanyExpiry: (
      query?: {
        /** @format int32 */
        withinDays?: number | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<ExpiryFlagDto[], any>({
        path: `/api/Ledger/expiry`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Ledger
     * @name LedgerSettlements
     * @request GET:/api/Ledger/settlements
     */
    ledgerSettlements: (
      query?: {
        /** @format date */
        from?: string | null;
        /** @format date */
        to?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<SettlementDto[], any>({
        path: `/api/Ledger/settlements`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags NonWorkingDay
     * @name NonWorkingDayGetRange
     * @request GET:/api/NonWorkingDay
     */
    nonWorkingDayGetRange: (
      query?: {
        /** @format date */
        from?: string | null;
        /** @format date */
        to?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<NonWorkingDayDto[], any>({
        path: `/api/NonWorkingDay`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags NonWorkingDay
     * @name NonWorkingDayImportPublicHolidays
     * @request POST:/api/NonWorkingDay/import/{year}
     */
    nonWorkingDayImportPublicHolidays: (
      year: number,
      params: RequestParams = {},
    ) =>
      this.request<NonWorkingDayDto[], any>({
        path: `/api/NonWorkingDay/import/${year}`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags NonWorkingDay
     * @name NonWorkingDayAddCompanyDay
     * @request POST:/api/NonWorkingDay/company
     */
    nonWorkingDayAddCompanyDay: (
      data: AddCompanyDayRequest,
      params: RequestParams = {},
    ) =>
      this.request<string, any>({
        path: `/api/NonWorkingDay/company`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags NonWorkingDay
     * @name NonWorkingDayRemoveCompanyDay
     * @request DELETE:/api/NonWorkingDay/{id}
     */
    nonWorkingDayRemoveCompanyDay: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/NonWorkingDay/${id}`,
        method: "DELETE",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Obstacle
     * @name ObstacleReport
     * @request POST:/api/Obstacle
     */
    obstacleReport: (data: ReportObstacleRequest, params: RequestParams = {}) =>
      this.request<string, any>({
        path: `/api/Obstacle`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Obstacle
     * @name ObstacleGetAll
     * @request GET:/api/Obstacle
     */
    obstacleGetAll: (params: RequestParams = {}) =>
      this.request<ObstacleDto[], any>({
        path: `/api/Obstacle`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Obstacle
     * @name ObstacleMine
     * @request GET:/api/Obstacle/mine
     */
    obstacleMine: (params: RequestParams = {}) =>
      this.request<ObstacleDto[], any>({
        path: `/api/Obstacle/mine`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Obstacle
     * @name ObstacleApprove
     * @request POST:/api/Obstacle/{id}/approve
     */
    obstacleApprove: (
      id: string,
      data: DecideRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/Obstacle/${id}/approve`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Obstacle
     * @name ObstacleReject
     * @request POST:/api/Obstacle/{id}/reject
     */
    obstacleReject: (
      id: string,
      data: DecideRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/Obstacle/${id}/reject`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Role
     * @name RoleGetRoles
     * @request GET:/api/Role
     */
    roleGetRoles: (params: RequestParams = {}) =>
      this.request<RoleDto[], any>({
        path: `/api/Role`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferOptions
     * @request GET:/api/Transfer/options
     */
    transferOptions: (params: RequestParams = {}) =>
      this.request<TransferOptionsDto, any>({
        path: `/api/Transfer/options`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferSubmit
     * @request POST:/api/Transfer
     */
    transferSubmit: (data: SubmitTransferRequest, params: RequestParams = {}) =>
      this.request<string, any>({
        path: `/api/Transfer`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferGetAll
     * @request GET:/api/Transfer
     */
    transferGetAll: (
      query?: {
        status?: string | null;
      },
      params: RequestParams = {},
    ) =>
      this.request<TransferRequestDto[], any>({
        path: `/api/Transfer`,
        method: "GET",
        query: query,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferMine
     * @request GET:/api/Transfer/mine
     */
    transferMine: (params: RequestParams = {}) =>
      this.request<TransferRequestDto[], any>({
        path: `/api/Transfer/mine`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferWithdraw
     * @request POST:/api/Transfer/{id}/withdraw
     */
    transferWithdraw: (id: string, params: RequestParams = {}) =>
      this.request<StatusDto, any>({
        path: `/api/Transfer/${id}/withdraw`,
        method: "POST",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferApprove
     * @request POST:/api/Transfer/{id}/approve
     */
    transferApprove: (
      id: string,
      data: ApproveTransferRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/Transfer/${id}/approve`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags Transfer
     * @name TransferReject
     * @request POST:/api/Transfer/{id}/reject
     */
    transferReject: (
      id: string,
      data: DecideRequest,
      params: RequestParams = {},
    ) =>
      this.request<StatusDto, any>({
        path: `/api/Transfer/${id}/reject`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserGetUsers
     * @request GET:/api/User
     */
    userGetUsers: (params: RequestParams = {}) =>
      this.request<UserDto[], any>({
        path: `/api/User`,
        method: "GET",
        format: "json",
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserCreateUser
     * @request POST:/api/User
     */
    userCreateUser: (data: CreateUserRequest, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/User`,
        method: "POST",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserUpdateUser
     * @request PUT:/api/User/{id}
     */
    userUpdateUser: (
      id: string,
      data: UpdateUserRequest,
      params: RequestParams = {},
    ) =>
      this.request<Blob, any>({
        path: `/api/User/${id}`,
        method: "PUT",
        body: data,
        type: ContentType.Json,
        ...params,
      }),

    /**
     * No description
     *
     * @tags User
     * @name UserDeleteUser
     * @request DELETE:/api/User/{id}
     */
    userDeleteUser: (id: string, params: RequestParams = {}) =>
      this.request<Blob, any>({
        path: `/api/User/${id}`,
        method: "DELETE",
        ...params,
      }),
  };
}
