#  Copyright (C) 2019 CZ.NIC z.s.p.o. (http://www.nic.cz/)
#
#  This is free software, licensed under the GNU General Public License v3.
#  See /LICENSE for more information.

from unittest import mock

import pytest
from flask import current_app

API_ENDPOINT = '/api/password'
PASSWORD_TYPES = ['foris_password', 'root_password']


def test_no_data(client):
    response = client.post(API_ENDPOINT, headers={"Content-Type": "application/json"})
    assert response.status_code == 400


@pytest.mark.parametrize('password_type', PASSWORD_TYPES)
def test_update_password(client, password_type):
    data = _get_password_data(password_type)
    with mock.patch('reforis.foris_controller_api.modules.password.check_password', return_value=True):
        response = client.post(
            API_ENDPOINT, json=data,
            headers={"Content-Type": "application/json"},
        )
    assert response.status_code == 200


@pytest.mark.parametrize('password_type', PASSWORD_TYPES)
def test_update_password_wrong_current_password(client, password_type):
    data = _get_password_data(password_type)
    with mock.patch('reforis.foris_controller_api.modules.password.check_password', return_value=False):
        response = client.post(
            API_ENDPOINT,
            json=data,
            headers={"Content-Type": "application/json"},
        )
    assert response.status_code == 400


@pytest.mark.parametrize('status, expected', [('good', 200), ('unset', 200), ('bad', 400)])
def test_update_root_password_current_root_password(client, status, expected):
    data = {**_get_password_data('root_password'), 'foris_password': 'new_foris', 'root_current_password': 'current'}
    module = 'reforis.foris_controller_api.modules.password'
    with (
        mock.patch(f'{module}.check_password', return_value=True),
        mock.patch(f'{module}.check_root_password', return_value=status) as check_root_password,
        mock.patch(f'{module}._update_password', return_value={'result': True}) as update_password,
    ):
        response = client.post(API_ENDPOINT, json=data)
    assert response.status_code == expected
    check_root_password.assert_called_once_with('current')
    # nothing is changed when the password of root is wrong
    assert update_password.call_count == (2 if expected == 200 else 0)


def test_update_root_password_without_current_root_password(client):
    module = 'reforis.foris_controller_api.modules.password'
    with (
        mock.patch(f'{module}.check_password', return_value=True),
        mock.patch(f'{module}.check_root_password', return_value='bad'),
    ):
        response = client.post(API_ENDPOINT, json=_get_password_data('root_password'))
    assert response.status_code == 400


@pytest.mark.parametrize('field', ['foris_password', 'root_password', 'root_current_password'])
@pytest.mark.parametrize('value', [None, 1, ['password']])
def test_update_password_wrong_type(client, field, value):
    data = {**_get_password_data('root_password'), field: value}
    with mock.patch('reforis.foris_controller_api.modules.password.check_password', return_value=True):
        response = client.post(API_ENDPOINT, json=data)
    assert response.status_code == 400


@pytest.mark.parametrize('about, foris_password, expected', [
    ({'customization': 'shield'}, 'new_test_password', 200),
    ({'customization': 'shield'}, 'other_password', 400),
    ({'customization': 'shield'}, None, 400),
    ({'customization': 'other'}, 'new_test_password', 400),
    ({}, 'new_test_password', 400),
])
def test_update_root_password_shield(client, about, foris_password, expected):
    module = 'reforis.foris_controller_api.modules.password'
    data = _get_password_data('root_password')
    if foris_password:
        data['foris_password'] = foris_password
    perform = current_app.backend.perform

    def perform_with_about(module, *args, **kwargs):
        return about if module == 'about' else perform(module, *args, **kwargs)

    with (
        mock.patch(f'{module}.check_password', return_value=True),
        mock.patch(f'{module}.check_root_password', return_value='bad'),
        mock.patch(f'{module}._update_password', return_value={'result': True}) as update_password,
        mock.patch.object(current_app.backend, 'perform', side_effect=perform_with_about),
    ):
        response = client.post(API_ENDPOINT, json=data)
    assert response.status_code == expected
    assert update_password.call_count == (2 if expected == 200 else 0)


@pytest.mark.parametrize('status, expected', [('good', True), ('bad', True), ('unset', False)])
def test_get_root_password_set(client, status, expected):
    with mock.patch('reforis.foris_controller_api.modules.password.check_root_password', return_value=status):
        response = client.get(API_ENDPOINT)
    assert response.json == {'password_set': True, 'root_password_set': expected}


def _get_password_data(password_type):
    return {
        'foris_current_password': 'current_test_password',
        password_type: 'new_test_password'
    }
