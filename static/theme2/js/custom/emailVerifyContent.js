
function getEmailVerifyContent(title, newTheme) {
	var html =
	`<div class="app-page-title mb-3 py-2">
		<div class="page-title-wrapper">
			<div class="page-title-heading">
				<div class="page-title-icon">
					<i class="fas fa-university text-primary"></i>
				</div>
				<div>${title}</div>
			</div>
			<div class="page-title-actions">
			</div>
		</div>
	</div>`;
	html +=
	`<div class="main-card mb-3 card">
		<div class="card-body">
			<div class="col-md-5 col-sm-12 col-12 mx-auto">
				<div class="form-group">
					<form id="emailVerifyForm" action="javascript:void(0);" class="custom-field-scope">
						<div class="full">
							<div class="input-group position-relative custom-field email-verify-field mb-2 mt-3 p-0 flex-nowrap">
								<input type="text" id="getVEmail" class="form-control" placeholder=" " />
								<label for="getVEmail">Enter Email</label>
								<div class="input-group-append">
									<button class="input-group-text bg-success text-white" onclick="getEmailVerifyByEmail()">Search</button>
								</div>
							</div>
						</div>
					</form>
				</div>
			</div>
			<div id="verificationDataTableWrapper"></div>
		</div>
	</div>`;
	html +=
	`<div class="main-card mb-3 card">
		<div class="card-header d-flex align-items-center py-2">
			<i class="fas fa-exclamation-circle text-danger mr-2"></i>
			<span class="font-weight-bold">Delivery Issues</span>
			<small class="text-muted ml-2 d-none d-sm-inline">Emails that could not reach recipients</small>
		</div>
		<div class="card-body">
			<div class="form-row align-items-end mb-4">
				<div class="col-auto">
					<label for="evFilter" class="small font-weight-bold text-muted mb-1">
						<i class="fas fa-calendar-alt mr-1"></i>Period
					</label>
					<select id="evFilter" class="form-control">
						<option value="today">Today</option>
						<option value="week">Last 7 days</option>
						<option value="month">Last 30 days</option>
						<option value="custom">Custom range</option>
					</select>
				</div>
				<div id="evCustomRange" style="display:none" class="col-auto">
					<div class="form-row">
						<div class="col-auto">
							<label for="evFrom" class="small font-weight-bold text-muted mb-1">From</label>
							<input type="date" id="evFrom" class="form-control" />
						</div>
						<div class="col-auto">
							<label for="evTo" class="small font-weight-bold text-muted mb-1">To</label>
							<input type="date" id="evTo" class="form-control" />
						</div>
						<div class="col-auto align-self-end">
							<button class="btn btn-primary" onclick="loadSuppressionList(1)">
								<i class="fas fa-search mr-1"></i>Go
							</button>
						</div>
					</div>
				</div>
			</div>
			<div class="el-tiles mb-4">
				<div class="el-tile" style="border-left:3px solid #fd7e14">
					<div class="el-tile__label"><i class="fas fa-exclamation-triangle mr-1" style="color:#fd7e14"></i>Dropped</div>
					<div class="el-tile__value" id="evCountDropped">&mdash;</div>
					<div class="el-tile__note">Could not deliver</div>
				</div>
				<div class="el-tile" style="border-left:3px solid #dc3545">
					<div class="el-tile__label"><i class="fas fa-ban mr-1" style="color:#dc3545"></i>Bounced</div>
					<div class="el-tile__value" id="evCountBounced">&mdash;</div>
					<div class="el-tile__note">Rejected by server</div>
				</div>
				<div class="el-tile" style="border-left:3px solid #6f42c1">
					<div class="el-tile__label"><i class="fas fa-shield-alt mr-1" style="color:#6f42c1"></i>Blocked</div>
					<div class="el-tile__value" id="evCountBlocked">&mdash;</div>
					<div class="el-tile__note">Blocked by provider</div>
				</div>
			</div>
			<div id="evTableWrapper"><p class="el-muted">Loading&hellip;</p></div>
		</div>
	</div>`;
	return html;
}
