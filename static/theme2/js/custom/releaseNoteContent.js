function releaseNoteContentEsc(value) {
	return String(value === undefined || value === null ? "" : value)
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

function getReleaseNoteAdminListContent(title) {
	return `
		<div class="app-page-title mb-3 py-2">
			<div class="page-title-wrapper">
				<div class="page-title-heading">
					<div class="page-title-icon"><i class="fa fa-bullhorn text-primary"></i></div>
					<div>${releaseNoteContentEsc(title || "Release Notes (Admin)")}</div>
				</div>
				<div class="page-title-actions" id="rnAdminPageActions">
					<button type="button" class="btn btn-outline-primary mr-2" onclick="releaseNoteAdminRefresh()">
						<i class="fa fa-refresh"></i>&nbsp;Refresh
					</button>
					<button type="button" class="btn btn-primary" id="rnCreateNoteBtn" onclick="releaseNoteAdminOpenEditor(0)">
						<i class="fa fa-plus-circle"></i>&nbsp;Create Release Note
					</button>
				</div>
			</div>
		</div>

		<ul class="nav nav-tabs mb-3" id="rnAdminTabs">
			<li class="nav-item">
				<a class="nav-link active" href="javascript:void(0)" id="rnTabList" onclick="rnSwitchAdminTab('list')">
					<i class="fa fa-list"></i>&nbsp;Release Notes
				</a>
			</li>
			<li class="nav-item">
				<a class="nav-link" href="javascript:void(0)" id="rnTabAnalytics" onclick="rnSwitchAdminTab('analytics')">
					<i class="fa fa-bar-chart"></i>&nbsp;Analytics
				</a>
			</li>
			<li class="nav-item">
				<a class="nav-link" href="javascript:void(0)" id="rnTabEmployees" onclick="rnSwitchAdminTab('employees')">
					<i class="fa fa-users"></i>&nbsp;Manage Employees
				</a>
			</li>
		</ul>

		<div id="rnTabContentList">
			<div class="row mb-3">
				<div class="col-md-4 col-sm-6 col-12 mb-2">
					<div class="card">
						<div class="card-body py-3">
							<div class="font-weight-bold">Total</div>
							<div class="h4 mb-0" id="rnAdminTotalCount">0</div>
						</div>
					</div>
				</div>
				<div class="col-md-4 col-sm-6 col-12 mb-2">
					<div class="card">
						<div class="card-body py-3">
							<div class="font-weight-bold">Draft</div>
							<div class="h4 mb-0 text-warning" id="rnAdminDraftCount">0</div>
						</div>
					</div>
				</div>
				<div class="col-md-4 col-sm-6 col-12 mb-2">
					<div class="card">
						<div class="card-body py-3">
							<div class="font-weight-bold">Published</div>
							<div class="h4 mb-0 text-success" id="rnAdminPublishedCount">0</div>
						</div>
					</div>
				</div>
			</div>

			<div class="main-card mt-2 mb-3 card">
				<div class="card-body">
					<div class="table-responsive">
						<table id="releaseNoteAdminTable" class="table table-bordered table-striped" style="width:100%">
							<thead>
								<tr class="bg-primary text-white">
									<th>S.No</th>
									<th>Release Details</th>
									<th>Impact | Note | Target Roles</th>
									<th>Dates</th>
									<th>Action</th>
								</tr>
							</thead>
							<tbody id="rnAdminTableBody">
								<tr>
									<td></td>
									<td></td>
									<td class="text-center">Loading...</td>
									<td></td>
									<td></td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>
			</div>
		</div>

		<div id="rnTabContentAnalytics" style="display:none;">
			<div class="main-card mb-3 card">
				<div class="card-header d-flex align-items-center justify-content-between flex-wrap">
					<div class="font-weight-bold">Contribution Analytics</div>
					<div class="d-flex align-items-center mt-2 mt-md-0">
						<input type="date" class="form-control form-control-sm mr-2" id="rnAnalyticsFrom" style="width:140px;" />
						<input type="date" class="form-control form-control-sm mr-2" id="rnAnalyticsTo" style="width:140px;" />
						<button class="btn btn-sm btn-primary" onclick="rnLoadAnalytics()">
							<i class="fa fa-filter"></i>&nbsp;Apply
						</button>
					</div>
				</div>
				<div class="card-body" id="rnAnalyticsBody">
					<div class="text-muted text-center py-3">Click the tab to load analytics.</div>
				</div>
			</div>
		</div>

		<div id="rnTabContentEmployees" style="display:none;">
			<div class="main-card mb-3 card">
				<div class="card-header d-flex justify-content-between align-items-center">
					<div class="font-weight-bold">Employees</div>
					<button class="btn btn-sm btn-primary" onclick="rnOpenAddEmployeeModal()">
						<i class="fa fa-plus"></i>&nbsp;Add Employee
					</button>
				</div>
				<div class="card-body" id="rnEmployeesBody">
					<div class="text-muted text-center py-3">Loading employees...</div>
				</div>
			</div>
		</div>

		<div class="modal fade" id="releaseNoteAdminDetailModal" tabindex="-1" role="dialog" aria-hidden="true">
			<div class="modal-dialog modal-lg" role="document">
				<div class="modal-content">
					<div class="modal-header">
						<h5 class="modal-title">Release Note Detail</h5>
						<button type="button" class="close text-white" data-dismiss="modal" aria-label="Close">
							<span aria-hidden="true">&times;</span>
						</button>
					</div>
					<div class="modal-body" id="rnAdminDetailBody"></div>
				</div>
			</div>
		</div>

		<div class="modal fade" id="releaseNoteSendMailModal" tabindex="-1" role="dialog" aria-hidden="true">
			<div class="modal-dialog" role="document">
				<div class="modal-content">
					<div class="modal-header">
						<h5 class="modal-title">Send Release Note</h5>
						<button type="button" class="close" data-dismiss="modal" aria-label="Close">
							<span aria-hidden="true">&times;</span>
						</button>
					</div>
					<div class="modal-body custom-field-scope">
						<input type="hidden" id="rnSendMailReleaseNoteId" value="0" />
						<div class="form-group custom-field">
							<input type="text" class="form-control" id="rnSendMailToEmails" placeholder=" ">
							<label for="rnSendMailToEmails">To Emails (comma separated)<sup class="text-danger">*</sup></label>
						</div>
						<div class="form-group mb-0 custom-field">
							<input type="text" class="form-control" id="rnSendMailCcEmails" placeholder=" ">
							<label for="rnSendMailCcEmails">CC Emails (comma separated)</label>
						</div>
					</div>
					<div class="modal-footer">
						<button type="button" class="btn btn-outline-secondary" data-dismiss="modal">Cancel</button>
						<button type="button" class="btn btn-primary" id="rnSendMailSubmitBtn" onclick="releaseNoteAdminSubmitSendMail()">
							<i class="fa fa-envelope"></i>&nbsp;Send
						</button>
					</div>
				</div>
			</div>
		</div>`;
}

function getReleaseNoteAdminEditorContent(title) {
	return `
		<div class="app-page-title mb-3 py-2">
			<div class="page-title-wrapper">
				<div class="page-title-heading">
					<div class="page-title-icon"><i class="fa fa-file-text text-primary"></i></div>
					<div id="rnEditorHeading">${releaseNoteContentEsc(title || "Create Release Note")}</div>
				</div>
				<div class="page-title-actions">
					<a href="javascript:void(0)" class="btn btn-primary" onclick="return releaseNoteBackToAdminList()">
						<i class="fa fa-arrow-circle-left"></i>&nbsp;Back
					</a>
				</div>
			</div>
		</div>

		<div class="main-card mt-3 mb-3 card">
			<div class="card-body">
				<form id="releaseNoteAdminForm" action="javascript:void(0);" class="custom-field-scope">
					<div class="row">
						<div class="col-md-3 col-sm-6 col-12">
							<div class="form-group custom-field">
								<input type="text" class="form-control" id="rnVersionLabel" maxlength="100" autocomplete="off" placeholder=" ">
								<label for="rnVersionLabel">Version Label</label>
							</div>
						</div>
						<div class="col-md-3 col-sm-6 col-12">
							<div class="form-group custom-field">
								<select class="form-control" id="rnReleaseType">
									<option value="">-- Select Type --</option>
									<option value="HOTFIX">Hotfix</option>
									<option value="MINOR">Minor</option>
									<option value="MAJOR">Major</option>
									<option value="FEATURE">Feature</option>
								</select>
								<label for="rnReleaseType">Release Type</label>
							</div>
						</div>
						<div class="col-md-6 col-sm-12 col-12">
							<div class="form-group custom-field">
								<input type="text" class="form-control" id="rnTitle" maxlength="250" autocomplete="off" placeholder=" ">
								<label for="rnTitle">Release Title<sup class="text-danger">*</sup></label>
							</div>
						</div>
					</div>

					<div class="row">
						<div class="col-md-12 col-12">
							<div class="form-group custom-field">
								<input type="text" class="form-control" id="rnImpactModules" maxlength="500" autocomplete="off" placeholder=" ">
								<label for="rnImpactModules">Impact Module (comma separated)<sup class="text-danger">*</sup></label>
							</div>
						</div>
					</div>

					<div class="row">
						<div class="col-md-12 col-12">
							<div class="form-group">
								<label>Target Roles<sup class="text-danger">*</sup></label>
								<div id="rnTargetRolesContainer" class="bg-white">Loading roles...</div>
								<small class="form-text text-muted">Only selected roles will see this release note on dashboard and release note page.</small>
							</div>
						</div>
					</div>

					<div class="row">
						<div class="col-md-12 col-12">
							<div class="form-group custom-field">
								<textarea class="form-control" rows="2" id="rnSummary" maxlength="1000" placeholder="Brief summary for listing preview"></textarea>
								<label for="rnSummary">Short Summary</label>
							</div>
						</div>
					</div>

					<div class="row">
						<div class="col-md-12 col-12">
							<div class="form-group custom-field">
								<textarea class="form-control" rows="8" id="releaseNoteContentEditor" placeholder="Describe updates, fixes and notes"></textarea>
								<label for="releaseNoteContentEditor">Release Content<sup class="text-danger">*</sup></label>
							</div>
						</div>
					</div>

					<div class="row">
						<div class="col-md-12 col-12">
							<div class="form-group">
								<label>Attachments (Image/PDF/Video/File)</label>
								<div class="card border-0 shadow-sm mb-3">
									<div class="card-body p-3 p-md-4">
										<div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between">
											<div class="mb-3 mb-md-0 pr-md-3">
												<div class="font-weight-semi-bold mb-1">Upload release assets</div>
												<div class="text-muted small">Images, PDFs, videos and supporting files can be attached here.</div>
											</div>
											<div class="d-flex flex-column flex-sm-row align-items-sm-center">
												<input type="file" id="rnAttachmentInput" multiple class="form-control-file mr-sm-3 mb-2 mb-sm-0" accept=".png,.jpg,.jpeg,.gif,.webp,.bmp,.pdf,.mp4,.mov,.avi,.mkv,.webm,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.zip" />
												<button class="btn btn-primary px-4" type="button" onclick="releaseNoteEditorUpload()">
													<i class="fa fa-upload"></i>&nbsp;Upload
												</button>
											</div>
										</div>
										<small class="form-text text-muted mt-3 mb-0">Select from the left list and preview on the right panel.</small>
									</div>
								</div>
							</div>
							<div class="row">
								<div class="col-lg-4 col-md-5 mb-2">
									<div class="card mb-0 h-100 border-0 shadow-sm">
										<div class="card-body p-3">
											<div class="d-flex justify-content-between align-items-center mb-3">
												<div class="font-weight-semi-bold">Attachment List</div>
												<span class="badge badge-light" id="rnAttachmentCountBadge">0</span>
											</div>
											<div id="rnAttachmentList" class="border rounded p-2" style="min-height: 220px; background:#f8fbff;">No attachment uploaded.</div>
										</div>
									</div>
								</div>
								<div class="col-lg-8 col-md-7 mb-2">
									<div class="card mb-0 h-100 border-0 shadow-sm">
										<div class="card-body p-3">
											<div id="rnAttachmentPreviewTitle" class="font-weight-semi-bold text-muted mb-3">No attachment selected.</div>
											<div id="rnAttachmentPreviewBody" class="border rounded p-2" style="min-height: 220px; background:#fcfdff;">
												<div class="text-muted">Upload and click Preview to view attachment here.</div>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>

					<div class="row mt-3">
						<div class="col-md-12">
							<div class="form-group">
								<label>Contributors</label>
								<div class="card border-0 shadow-sm">
									<div class="card-body p-3">
										<div class="d-flex align-items-center mb-3">
											<div class="position-relative mr-2" id="rnContributorDropdown" style="min-width:260px;max-width:300px;">
												<div class="form-control d-flex align-items-center" id="rnEmpTrigger" onclick="rnToggleEmpDropdown(event)" style="cursor:pointer;min-height:38px;padding:4px 10px;">
													<div id="rnEmpTriggerDisplay" class="d-flex align-items-center flex-grow-1"><span class="text-muted small">-- Select Employee --</span></div>
													<i class="fa fa-chevron-down ml-2 text-muted"></i>
												</div>
												<div id="rnEmpDropdownPanel" class="border rounded bg-white shadow-sm" style="display:none;position:absolute;z-index:9999;top:calc(100% + 2px);left:0;right:0;max-height:300px;">
													<div class="p-2 border-bottom">
														<input type="text" class="form-control form-control-sm" id="rnEmpSearchInput" placeholder="Search..." oninput="rnFilterEmpDropdown(this.value)" onclick="event.stopPropagation()">
													</div>
													<div id="rnEmpDropdownList" style="overflow-y:auto;max-height:240px;"></div>
												</div>
												<input type="hidden" id="rnContributorEmployeeId" value="">
											</div>
											<button class="btn btn-sm btn-outline-primary" type="button" onclick="rnAddContributor()">
												<i class="fa fa-plus"></i>&nbsp;Add
											</button>
										</div>
										<div id="rnContributorList">
											<div class="text-muted small">No contributors added yet.</div>
										</div>
										<div class="mt-2 small">
											<span class="text-muted">Total: </span>
											<strong id="rnContributorTotal">0%</strong>
											<span id="rnContributorRemaining" class="ml-3 text-info">Remaining: <strong>0%</strong></span>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>

					<div class="row mt-3">
						<div class="col-md-12 text-right">
							<button class="btn btn-outline-secondary mr-2" type="button" onclick="releaseNoteEditorReset()">
								<i class="fa fa-undo"></i>&nbsp;Reset
							</button>
							<button class="btn btn-warning mr-2" type="button" onclick="releaseNoteEditorSaveDraft()">
								<i class="fa fa-save"></i>&nbsp;Save Draft
							</button>
							<button class="btn btn-success" type="button" onclick="releaseNoteEditorPublish()">
								<i class="fa fa-paper-plane"></i>&nbsp;Publish
							</button>
						</div>
					</div>
				</form>
			</div>
		</div>`;
}

function getReleaseNoteAddEmployeeModalContent() {
	return `
		<div class="modal fade" id="rnAddEmployeeModal" tabindex="-1" role="dialog" aria-hidden="true">
			<div class="modal-dialog" role="document">
				<div class="modal-content">
					<div class="modal-header">
						<h5 class="modal-title">Add / Edit Employee</h5>
						<button type="button" class="close" data-dismiss="modal" aria-label="Close">
							<span aria-hidden="true">&times;</span>
						</button>
					</div>
					<div class="modal-body custom-field-scope">
						<input type="hidden" id="rnEmpModalEmployeeId" value="0" />
						<div class="form-group custom-field">
							<input type="number" class="form-control" id="rnEmpModalUserId" placeholder=" ">
							<label>User ID (from USER table)</label>
						</div>
						<div class="form-group custom-field">
							<input type="text" class="form-control" id="rnEmpModalDepartment" maxlength="100" placeholder=" ">
							<label>Department</label>
						</div>
						<div class="form-group custom-field">
							<input type="text" class="form-control" id="rnEmpModalDesignation" maxlength="100" placeholder=" ">
							<label>Designation</label>
						</div>
						<div class="form-group custom-field">
							<select class="form-control" id="rnEmpModalContributionCategory">
								<option value="DOCUMENTATION">Documentation</option>
								<option value="UI_UX_DESIGN">UI/UX Design</option>
								<option value="FRONTEND">Frontend</option>
								<option value="BACKEND">Backend</option>
								<option value="TESTING">Testing</option>
								<option value="RELEASE">Release</option>
							</select>
							<label>Contribution Category</label>
						</div>
					</div>
					<div class="modal-footer">
						<button type="button" class="btn btn-outline-secondary" data-dismiss="modal">Cancel</button>
						<button type="button" class="btn btn-primary" onclick="rnSubmitSaveEmployee()">
							<i class="fa fa-save"></i>&nbsp;Save
						</button>
					</div>
				</div>
			</div>
		</div>`;
}

function getReleaseNoteUserListContent(title) {
	return `
		<div class="app-page-title mb-3 py-2">
			<div class="page-title-wrapper">
				<div class="page-title-heading">
					<div class="page-title-icon"><i class="fa fa-newspaper-o text-primary"></i></div>
					<div>
						${releaseNoteContentEsc(title || "Release Notes")}
						<span id="rnUserNewCountBadge" class="badge badge-danger ml-2" style="display:none;">0 NEW</span>
					</div>
				</div>
				<div class="page-title-actions">
					<button type="button" class="btn btn-outline-secondary mr-2" onclick="releaseNoteUserBack()">
						<i class="fa fa-arrow-left"></i>&nbsp;Back
					</button>
					<button type="button" class="btn btn-outline-primary" onclick="releaseNoteUserRefresh()">
						<i class="fa fa-refresh"></i>&nbsp;Refresh
					</button>
				</div>
			</div>
		</div>

		<div class="main-card mt-2 mb-3 card">
			<div class="card-body" id="rnLatestContainer">
				<div class="text-muted">Loading latest release note...</div>
			</div>
		</div>

		<div class="main-card mt-2 mb-3 card">
			<div class="card-header">
				<div class="font-weight-bold">Past Releases</div>
			</div>
			<div class="card-body" id="rnPastContainer">
				<div class="text-muted">Loading past release notes...</div>
			</div>
		</div>

		<div class="modal fade" id="releaseNoteUserDetailModal" tabindex="-1" role="dialog" aria-hidden="true">
			<div class="modal-dialog modal-lg" role="document">
				<div class="modal-content">
					<div class="modal-header">
						<h5 class="modal-title">Release Note Detail</h5>
						<button type="button" class="close" data-dismiss="modal" aria-label="Close">
							<span aria-hidden="true">&times;</span>
						</button>
					</div>
					<div class="modal-body" id="rnUserDetailBody"></div>
					<div class="modal-footer">
						<button type="button" class="btn btn-outline-primary" data-dismiss="modal">
							<i class="fa fa-arrow-left"></i>&nbsp;Back
						</button>
					</div>
				</div>
			</div>
		</div>`;
}
