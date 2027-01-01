import Link from "next/link";
import { Search } from "lucide-react";
import { pageHref } from "../model/list-query.js";

export function ListPageFilters({ path, query, filterName, filterLabel, options = [] }) {
  return (
    <form method="get" action={path} className="list-page-filters">
      <input type="hidden" name="page" value="1" />
      {filterName && (
        <select className="select list-filter-select" name={filterName} defaultValue={query[filterName] || ""} aria-label={filterLabel}>
          <option value="">Tất cả {filterLabel.toLocaleLowerCase("vi")}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      )}
      <label className="list-filter-date">
        <span className="sr-only">Từ ngày</span>
        <input className="input" type="date" name="date_from" defaultValue={query.date_from || ""} aria-label="Từ ngày" />
      </label>
      <label className="list-filter-date">
        <span className="sr-only">Đến ngày</span>
        <input className="input" type="date" name="date_to" defaultValue={query.date_to || ""} aria-label="Đến ngày" />
      </label>
      <button className="btn btn-primary btn-sm list-filter-submit" type="submit">
        <Search size={16} /> Tìm kiếm
      </button>
    </form>
  );
}

export function ListPagination({ path, params, pagination, label }) {
  if (pagination.totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label={`Phân trang ${label}`}>
      <Link
        className={`pagination-btn${pagination.page <= 1 ? " disabled" : ""}`}
        aria-disabled={pagination.page <= 1}
        href={pageHref(path, params, Math.max(1, pagination.page - 1))}
      >
        Trước
      </Link>
      {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).map((page) => (
        <Link
          key={page}
          className={`pagination-btn${pagination.page === page ? " active" : ""}`}
          aria-current={pagination.page === page ? "page" : undefined}
          href={pageHref(path, params, page)}
        >
          {page}
        </Link>
      ))}
      <Link
        className={`pagination-btn${pagination.page >= pagination.totalPages ? " disabled" : ""}`}
        aria-disabled={pagination.page >= pagination.totalPages}
        href={pageHref(path, params, Math.min(pagination.totalPages, pagination.page + 1))}
      >
        Sau
      </Link>
    </nav>
  );
}
